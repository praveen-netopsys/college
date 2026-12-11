from typing import Dict, List, Literal, Optional
from pydantic import BaseModel, Field


class MarkingScheme(BaseModel):
    correctMarks: float = Field(default=4.0, ge=0)
    negativeMarks: float = Field(default=1.0, ge=0)
    unattemptedMarks: float = Field(default=0.0)


class AnswerKeySet(BaseModel):
    setCode: str
    answers: Dict[str, str]  # e.g. {"1": "A", "2": "C", ...}
    bonusQuestions: List[int] = Field(default_factory=list)


class ParseKeyResponse(BaseModel):
    sets: List[AnswerKeySet]
    totalQuestions: int
    sourceType: str
    warnings: List[str] = Field(default_factory=list)


class QuestionEvaluation(BaseModel):
    questionNo: int
    selectedOption: Optional[str] = None
    correctOption: Optional[str] = None
    status: Literal["CORRECT", "WRONG", "UNATTEMPTED", "AMBIGUOUS", "BONUS"]
    marksAwarded: float
    fillRatios: Dict[str, float] = Field(default_factory=dict)
    confidence: float


class EvaluateOmrResponse(BaseModel):
    templateId: str
    rollNumber: str
    examCentreCode: str
    bookletCode: str
    detectedSet: str
    totalQuestions: int
    correctCount: int
    wrongCount: int
    unattemptedCount: int
    ambiguousCount: int
    bonusCount: int
    totalScore: float
    maxScore: float
    percentage: float
    overallConfidence: float
    alignmentMethod: str
    questions: List[QuestionEvaluation]
    annotatedImageBase64: str
