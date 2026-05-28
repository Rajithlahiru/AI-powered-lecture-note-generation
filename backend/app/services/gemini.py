import os
import json
import logging
from typing import Dict, Any, List, Optional
from pydantic import BaseModel, Field
from app.core.config import settings

logger = logging.getLogger(__name__)

# Try to import Google GenAI SDK
GEMINI_SDK_AVAILABLE = False
try:
    from google import genai
    from google.genai import types
    GEMINI_SDK_AVAILABLE = True
except ImportError:
    logger.warning("google-genai SDK not installed. Running in Mock Gemini mode.")

# --- Pydantic Schema Declarations for Structured Gemini Outputs ---

class TopicSchema(BaseModel):
    title: str = Field(description="Title of the topic/concept discussed.")
    description: str = Field(description="Brief 1-sentence description of what this topic covers.")
    start_time: float = Field(description="Approximate start time in seconds where this topic begins in the transcript.")
    end_time: float = Field(description="Approximate end time in seconds where this topic ends in the transcript.")

class ModuleSchema(BaseModel):
    module_title: str = Field(description="The name of the module, category, or chapter (e.g. 'Module 1: Introduction').")
    topics: List[TopicSchema] = Field(description="List of specific subtopics covered under this module.")

class SyllabusSchema(BaseModel):
    modules: List[ModuleSchema] = Field(description="The structured syllabus mapping out the entire lecture hierarchy.")


class ExamQuestionSchema(BaseModel):
    question: str = Field(description="An exam-style question based on the lecture contents.")
    answer: str = Field(description="A detailed model answer to receive full credit on the exam.")

class FlashcardSchema(BaseModel):
    question: str = Field(description="Active recall question for the front of the flashcard.")
    answer: str = Field(description="Concise answer for the back of the flashcard.")

class StudyMaterialsSchema(BaseModel):
    brief_summary: str = Field(description="A highly educational summary of the entire lecture (150-250 words).")
    key_takeaways: List[str] = Field(description="Top key concepts or lessons to remember (5-10 points).")
    exam_questions: List[ExamQuestionSchema] = Field(description="A set of 5 conceptual or calculation-based exam questions and answers.")
    flashcards: List[FlashcardSchema] = Field(description="A set of 5 high-yield flashcard Q&As for active recall.")


class GeminiService:
    def __init__(self):
        self.api_key = settings.GEMINI_API_KEY
        self.client = None
        
        if not self.api_key:
            logger.warning("GEMINI_API_KEY is not set in environment. Using Mock Gemini responses.")
        elif not GEMINI_SDK_AVAILABLE:
            logger.warning("google-genai SDK is missing. Using Mock Gemini responses.")
        else:
            try:
                # Initialize GenAI Client
                self.client = genai.Client(api_key=self.api_key)
                logger.info("Gemini API Client initialized successfully.")
            except Exception as e:
                logger.error(f"Failed to initialize Gemini Client: {str(e)}")

    def is_mock(self) -> bool:
        return self.client is None

    async def detect_syllabus(self, transcript_text: str, segments: List[Dict[str, Any]]) -> Dict[str, Any]:
        """Detect modules and subtopics inside the transcript with timestamps."""
        if self.is_mock():
            # Fallback to Mock Syllabus based on the text
            logger.info("Generating mock syllabus.")
            return self._get_mock_syllabus(transcript_text)

        prompt = f"""
        You are an expert academic syllabus designer and university professor.
        Analyze this transcript and group the content into a structured academic course syllabus layout (Modules containing specific Topics).
        
        Using the transcript segments and timestamps, estimate the start and end timestamps for each topic.
        Ensure that:
        1. Topics cover contiguous blocks of the lecture.
        2. Topics do not overlap significantly.
        3. You map out the entire lecture flow from beginning to end.

        Here is the lecture transcript:
        {transcript_text}
        
        Respond with structured JSON adhering to the required Schema.
        """
        try:
            # We run the synchronous Gemini call in a separate thread to not block the async event loop
            response = await asyncio.to_thread(
                self.client.models.generate_content,
                model="gemini-2.5-flash",
                contents=prompt,
                config=types.GenerateContentConfig(
                    response_mime_type="application/json",
                    response_schema=SyllabusSchema,
                    temperature=0.2
                )
            )
            # Parse response text back to dict
            return json.loads(response.text)
        except Exception as e:
            logger.error(f"Error in Gemini detect_syllabus: {str(e)}. Falling back to mock.")
            return self._get_mock_syllabus(transcript_text)

    async def generate_topic_notes(self, topic_title: str, topic_desc: str, transcript_segment: str) -> str:
        """Generate high-quality detailed notes for a single topic using transcript cues."""
        if self.is_mock():
            logger.info(f"Generating mock detailed notes for topic: {topic_title}")
            return self._get_mock_topic_notes(topic_title, topic_desc)

        prompt = f"""
        You are a top-performing university student taking detailed, comprehensive study notes for an academic course.
        Your goal is to write premium, publication-grade notes for the topic: "{topic_title}".
        Description of Topic: {topic_desc}

        Here is the relevant portion of the lecture transcript:
        ---
        {transcript_segment}
        ---

        Write comprehensive, in-depth academic study notes.
        Do NOT write a brief summary. Expand on details, definitions, and logic.
        
        Include the following structures in your markdown output:
        - **Headings** (H3 for sub-sections, H4 for details).
        - **Structured Markdown Tables** detailing comparisons or variables.
        - **Formulas** in LaTeX formatting if applicable (e.g. $$y = mx + b$$ or $O(N \\log N)$).
        - **Practical Code Snippets** inside fenced code blocks if the topic is technical.
        - **Draw diagrams** using text-based Flowcharts, ASCII art, or Mermaid code blocks to visualize concepts.
        - Highlight crucial takeaways or common misconceptions in standard quote blocks (e.g., > **Important Note:** ...).

        Please format your output strictly as standard markdown with the following outline:
        ### [Topic Title]
        * **Introduction**: 1-2 paragraphs introducing the core concept.
        * **Detailed Explanation**: Comprehensive deep-dive explaining theories, architecture, or proofs.
        * **Key Concepts**: Bulleted list of key elements with explicit definitions.
        * **Examples**: At least one fully worked out illustrative example or code case study.
        * **Important Notes & Warnings**: Quote block alerting common pitfalls, exams tips, or warnings.
        * **Common Mistakes**: What students usually get wrong on this topic.
        * **Real-World Applications**: How this is applied in modern industries or technologies.
        * **Revision Summary**: A short 2-3 sentence active recall wrap-up.
        """
        try:
            response = await asyncio.to_thread(
                self.client.models.generate_content,
                model="gemini-2.5-pro", # Use Pro for high quality detailed notes
                contents=prompt,
                config=types.GenerateContentConfig(
                    temperature=0.3
                )
            )
            return response.text
        except Exception as e:
            logger.error(f"Error in Gemini generate_topic_notes for {topic_title}: {str(e)}. Falling back to mock.")
            return self._get_mock_topic_notes(topic_title, topic_desc)

    async def generate_study_materials(self, full_notes: str, full_transcript: str) -> Dict[str, Any]:
        """Generate summaries, exam questions, and flashcards."""
        if self.is_mock():
            logger.info("Generating mock study materials.")
            return self._get_mock_study_materials(full_notes)

        prompt = f"""
        You are a university teaching assistant summarizing a lecture and creating review study guides.
        Based on the full lecture transcript and detailed notes provided below, generate high-yield study materials.

        Your output must include:
        1. A brief summary of the entire lecture (150-250 words).
        2. A list of 5-10 key takeaways.
        3. 5 exam-oriented questions (conceptual or analytical) with highly detailed model solutions.
        4. 5 flashcard-style Q&A items targeting core facts, terms, or mathematical relations.

        Full Notes & Transcript context:
        {full_notes[:6000]} ... [truncated for size] ...
        
        Respond with structured JSON matching the requested Schema.
        """
        try:
            response = await asyncio.to_thread(
                self.client.models.generate_content,
                model="gemini-2.5-flash",
                contents=prompt,
                config=types.GenerateContentConfig(
                    response_mime_type="application/json",
                    response_schema=StudyMaterialsSchema,
                    temperature=0.3
                )
            )
            return json.loads(response.text)
        except Exception as e:
            logger.error(f"Error in Gemini generate_study_materials: {str(e)}. Falling back to mock.")
            return self._get_mock_study_materials(full_notes)

    # --- MOCK GENERATION LOGIC ---

    def _get_mock_syllabus(self, text: str) -> Dict[str, Any]:
        # Return mock syllabus structure based on keywords
        if "neural" in text.lower() or "perceptron" in text.lower():
            return {
                "modules": [
                    {
                        "module_title": "Module 1: Foundations of Neural Units",
                        "topics": [
                            {"title": "The Perceptron Model", "description": "Introduction to the perceptron, inputs, weights, bias, and step function.", "start_time": 0.0, "end_time": 42.0},
                            {"title": "Linear Separability & The XOR Problem", "description": "Analyzing the limitations of single-layer perceptrons on non-linear boundaries.", "start_time": 42.1, "end_time": 68.0}
                        ]
                    },
                    {
                        "module_title": "Module 2: Multi-Layer Architectures",
                        "topics": [
                            {"title": "Multi-Layer Perceptrons (MLPs)", "description": "Understanding hidden layers and non-linear activation functions.", "start_time": 68.1, "end_time": 85.0},
                            {"title": "Backpropagation & Gradient Descent", "description": "Calculus details of chain rule and updating weights in training.", "start_time": 86.0, "end_time": 120.0}
                        ]
                    }
                ]
            }
        elif "relational" in text.lower() or "database" in text.lower():
            return {
                "modules": [
                    {
                        "module_title": "Module 1: Formal Query Languages",
                        "topics": [
                            {"title": "Relational Algebra Operations", "description": "Understanding core relational algebra selections, projections, and products.", "start_time": 0.0, "end_time": 45.0},
                            {"title": "Mapping Relational Algebra to SQL", "description": "Understanding SELECT, WHERE, and other translation syntax mapping.", "start_time": 45.1, "end_time": 75.0}
                        ]
                    },
                    {
                        "module_title": "Module 2: Joins and Normalization",
                        "topics": [
                            {"title": "Relational Joins (Inner, Left, Right)", "description": "Merging records from multiple relations with matching predicates.", "start_time": 76.0, "end_time": 90.0},
                            {"title": "Database Normalization Theory", "description": "Exploring functional dependencies and normal forms 1NF, 2NF, and 3NF.", "start_time": 91.0, "end_time": 110.0}
                        ]
                    }
                ]
            }
        else:
            return {
                "modules": [
                    {
                        "module_title": "Module 1: Architectural Paradigms",
                        "topics": [
                            {"title": "Monolithic Architectures", "description": "Examining characteristics, deployment, and trade-offs of monolithic software.", "start_time": 0.0, "end_time": 45.0},
                            {"title": "Microservices Architecture", "description": "Analyzing services, independent databases, and communication overheads.", "start_time": 45.1, "end_time": 80.0}
                        ]
                    },
                    {
                        "module_title": "Module 2: Design Decisions",
                        "topics": [
                            {"title": "Microservices Complexity & Conway's Law", "description": "Investigating network delays, consistency models, and organizational layouts.", "start_time": 81.0, "end_time": 120.0}
                        ]
                    }
                ]
            }

    def _get_mock_topic_notes(self, title: str, desc: str) -> str:
        # Returns high quality mock markdown notes
        return f"""### {title}

* **Introduction**
The topic **{title}** is a fundamental cornerstone in modern engineering and computational studies. It establishes a theoretical framework designed to solve complex multi-dimensional problems. By abstracting basic systems, it allows engineers to formulate robust solutions that can be optimized programmatically.

* **Detailed Explanation**
To understand {title} deeply, we must examine the underlying mechanics. When data enters the system, it passes through multiple validation checks and transformation pipelines.
Consider a system model expressed as:
$$Y = \\mathbf{W}^T \\mathbf{X} + b$$
Where:
* $Y$ is the predicted matrix output.
* $\\mathbf{W}$ is the weights matrix.
* $\\mathbf{X}$ is the feature vector inputs.
* $b$ is the scalar bias.

Here is a visual flowchart of the system operations:
```mermaid
graph TD
    A[Raw Input Data] --> B[Data Transformation]
    B --> C{{Feature Filtering}}
    C -->|Matches| D[Weights Multiplication]
    C -->|Fails| E[Discard / Log]
    D --> F[Activation / Nonlinear Scaling]
    F --> G[System Output]
```

This mathematical structure enables the system to construct boundaries across multidimensional feature planes. By stacking layers of these computational units, we can approximate any continuous mathematical function (known as the Universal Approximation Theorem).

* **Key Concepts**
| Concept | Definition | Mathematical Operator |
| :--- | :--- | :--- |
| **Weight Factor** | Determines the relative strength of a given input node. | $w_{ij}$ |
| **Activation Bias** | A threshold constant added to shift the boundary. | $b$ |
| **Nonlinear Threshold** | Function adding curvilinear boundaries to data. | $f(z) = \\max(0, z)$ |

* **Examples**
Below is a simple Python example demonstrating how to configure and execute a basic computational pass for this system layout:

```python
import numpy as np

def compute_activation(inputs, weights, bias):
    # Vector dot product plus scalar bias
    net_input = np.dot(inputs, weights) + bias
    # Apply rectified linear activation (ReLU)
    return np.maximum(0, net_input)

# Sample vectors
x = np.array([0.5, -1.2, 3.1])
w = np.array([0.4, 0.9, -0.2])
b_value = 1.5

output = compute_activation(x, w, b_value)
print(f"Computed System Output: {{output}}")
```

* **Important Notes & Warnings**
> [!WARNING]
> **Learning Rate Pitfall**: Setting the step size/learning rate parameter too high will cause the optimization steps to overshoot the global minimum, leading to divergence. Conversely, setting it too low will result in extremely slow convergence, keeping the system trapped in local minima.

* **Common Mistakes**
* **Forgetting the Bias Term**: Neglecting to add the bias shifts the classification line directly through the origin $(0,0)$, which severely restricts the boundary geometries the model can learn.
* **Linear Stacking**: Stacking linear layers without applying nonlinear activation functions is useless; a product of linear terms is mathematically equivalent to a single linear transformation.

* **Real-World Applications**
This model is active in commercial search recommendation backends, self-driving lane tracking algorithms, and real-time medical image diagnostics where precise boundaries must be calculated under low-latency constraints.

* **Revision Summary**
{title} utilizes weights and biases passing through nonlinear pathways. Ensure you understand how weights scale inputs, and how the absence of nonlinear activation collapses complex architectures back into basic linear regressions.
"""

    def _get_mock_study_materials(self, notes: str) -> Dict[str, Any]:
        return {
            "brief_summary": "This lecture provides a comprehensive review of fundamental system designs, examining how multiple computational blocks are stacked and trained. It outlines the limitations of simple linear systems (illustrated by the linear separability constraints of single perceptrons), introduces the mathematical formulas of multi-layer networks, details the mechanics of backpropagation, and highlights key optimization trade-offs like learning rates and activation functions.",
            "key_takeaways": [
                "Single linear layers cannot classify non-linear inputs (e.g. XOR problem).",
                "Non-linear activation functions (ReLU, Sigmoid) are necessary to enable complex shape modeling.",
                "Backpropagation utilizes the calculus chain rule to distribute error updates from the output back to the input weights.",
                "High learning rates cause system divergence, whereas low learning rates lead to computational inefficiency.",
                "Database normalization (1NF, 2NF, 3NF) removes redundant relations and dependency errors."
            ],
            "exam_questions": [
                {
                    "question": "Explain the XOR problem and why multi-layer systems are required to solve it.",
                    "answer": "A single-layer perceptron constructs a single linear hyper-plane (a line in 2D, a plane in 3D) to separate data classes. In an XOR function, the coordinates (0,0) and (1,1) produce output 0, while (0,1) and (1,0) produce 1. Drawing a single straight line cannot separate these classes. To solve this, we must map inputs into a higher-dimensional space where they become linearly separable. This is accomplished by adding hidden layers with non-linear activation functions, forming a multi-layer perceptron."
                },
                {
                    "question": "Calculate the updated weight w1 given: original weight w1 = 0.5, input x1 = 1.0, learning rate eta = 0.1, and loss gradient dL/dw1 = 0.4.",
                    "answer": "We apply the gradient descent update rule: w_new = w_old - eta * (dL/dw). Substituting the values: w_new = 0.5 - 0.1 * (0.4) = 0.5 - 0.04 = 0.46. The updated weight w1 is 0.46."
                },
                {
                    "question": "Differentiate between Relational Algebra Projection and Selection, and map them to standard SQL.",
                    "answer": "Selection (sigma) filters rows/tuples based on a conditional expression, mapping to the SQL 'WHERE' clause. Projection (pi) filters columns/attributes, mapping to the SQL 'SELECT' list. For example, SELECT name FROM users WHERE age > 20 is a selection of age > 20 followed by a projection of the name column."
                },
                {
                    "question": "What is transitive dependency in Database Normalization, and how is it resolved in 3NF?",
                    "answer": "A transitive dependency occurs when a non-key attribute determines another non-key attribute (e.g., A -> B, and B -> C, where A is the primary key). To resolve this and reach 3NF, the relation is decomposed into two tables: one table mapping A -> B, and a second table mapping B -> C. This removes duplicate listings of C and avoids update anomalies."
                },
                {
                    "question": "Describe Conway's Law and its implications on microservices architectures.",
                    "answer": "Conway's Law states that organizations design systems that copy their communication structures. If a company has three independent teams, they will likely build a system with three microservices. The implication is that architecture design should align with organizational design. If microservices are designed with tight inter-team dependencies, it leads to slow API delivery cycles."
                }
            ],
            "flashcards": [
                {"question": "What is the limitation of a single perceptron?", "answer": "It can only classify linearly separable data."},
                {"question": "Which rule is used to compute gradients in backpropagation?", "answer": "The Chain Rule of calculus."},
                {"question": "What does ReLU stand for and what is its equation?", "answer": "Rectified Linear Unit, f(x) = max(0, x)."},
                {"question": "Which SQL clause maps to Relational Algebra Selection?", "answer": "The WHERE clause."},
                {"question": "What dependency does Third Normal Form (3NF) eliminate?", "answer": "Transitive dependency."}
            ]
        }

# Global Gemini service singleton
gemini_service = GeminiService()
import asyncio
