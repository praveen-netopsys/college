from typing import Any, Dict, List, Tuple
from app.schemas import AnswerKeySet, MarkingScheme, QuestionEvaluation


def grade_omr_responses(
    raw_questions: List[Dict[str, Any]],
    answer_sets: List[AnswerKeySet],
    booklet_code: str,
    scheme: MarkingScheme,
    override_set_code: str | None = None,
) -> Tuple[str, List[QuestionEvaluation], Dict[str, Any]]:
    """
    Matches the student's booklet/set code against multi-set answer keys,
    applies positive/negative/bonus marking, and returns detailed metrics.
    """
    if not answer_sets:
        raise ValueError("At least one answer key set is required for grading")

    selected_set = answer_sets[0]
    target_code = (override_set_code or "").strip().upper()

    if target_code:
        for s in answer_sets:
            if s.setCode.strip().upper() == target_code:
                selected_set = s
                break
    elif booklet_code and "?" not in booklet_code:
        # Try matching booklet code prefix or suffix to setCode
        for s in answer_sets:
            if s.setCode.strip().upper() in booklet_code.upper():
                selected_set = s
                break

    evaluations: List[QuestionEvaluation] = []
    correct_count = 0
    wrong_count = 0
    unattempted_count = 0
    ambiguous_count = 0
    bonus_count = 0
    total_score = 0.0
    confidence_sum = 0.0

    bonus_set = set(selected_set.bonusQuestions)

    for q in raw_questions:
        q_no = q["questionNo"]
        correct_opt = selected_set.answers.get(str(q_no))
        selected_opt = q["selectedOption"]
        is_ambiguous = q["isAmbiguous"]
        confidence_sum += q["confidence"]

        if q_no in bonus_set:
            status = "BONUS"
            marks = scheme.correctMarks
            bonus_count += 1
        elif is_ambiguous:
            status = "AMBIGUOUS"
            marks = 0.0
            ambiguous_count += 1
        elif selected_opt is None:
            status = "UNATTEMPTED"
            marks = scheme.unattemptedMarks
            unattempted_count += 1
        elif correct_opt and selected_opt.upper() == correct_opt.upper():
            status = "CORRECT"
            marks = scheme.correctMarks
            correct_count += 1
        else:
            status = "WRONG"
            marks = -scheme.negativeMarks
            wrong_count += 1

        total_score += marks
        evaluations.append(
            QuestionEvaluation(
                questionNo=q_no,
                selectedOption=selected_opt,
                correctOption=correct_opt,
                status=status,
                marksAwarded=marks,
                fillRatios=q["fillRatios"],
                confidence=q["confidence"],
            )
        )

    total_q = len(raw_questions)
    max_score = total_q * scheme.correctMarks
    percentage = round((total_score / max_score) * 100.0, 2) if max_score > 0 else 0.0
    overall_confidence = round(confidence_sum / total_q, 3) if total_q > 0 else 0.0

    summary = {
        "totalQuestions": total_q,
        "correctCount": correct_count,
        "wrongCount": wrong_count,
        "unattemptedCount": unattempted_count,
        "ambiguousCount": ambiguous_count,
        "bonusCount": bonus_count,
        "totalScore": round(total_score, 2),
        "maxScore": round(max_score, 2),
        "percentage": percentage,
        "overallConfidence": overall_confidence,
    }

    return selected_set.setCode, evaluations, summary
