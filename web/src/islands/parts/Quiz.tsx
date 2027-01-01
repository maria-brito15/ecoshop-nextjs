// Quiz of the education page: one question at a time, with the explanation after each answer.
import { useState } from "react";
import Icon from "./Icon";

const QUESTIONS = [
  {
    q: "Which bin colour is used for plastic in Brazil?",
    opts: ["Blue", "Red", "Green", "Yellow"],
    ans: 1,
    exp: "Red is for plastic, blue for paper, green for glass and yellow for metal.",
  },
  {
    q: "Which gas do food scraps release when they rot in a landfill?",
    opts: ["Oxygen", "Ozone", "Methane", "Nitrogen"],
    ans: 2,
    exp: "Without air, organic matter releases methane, a greenhouse gas stronger than carbon dioxide.",
  },
  {
    q: "What should you do before putting a food package in the recycling?",
    opts: ["Burn the label", "Rinse it", "Fill it with water", "Tie it in a plastic bag"],
    ans: 1,
    exp: "Food residue can spoil the rest of the batch, so a quick rinse helps.",
  },
  {
    q: "Which of these can’t go in the recycling?",
    opts: ["Aluminum can", "Used toilet paper", "PET bottle", "Newspaper"],
    ans: 1,
    exp: "Used toilet paper is contaminated. The other three can be recycled.",
  },
  {
    q: "Where should old batteries go?",
    opts: ["The metal bin", "The garden", "A battery collection point", "The organic bin"],
    ans: 2,
    exp: "Batteries hold toxic metals. Shops that sell them usually have a collection box.",
  },
] as const;

export default function Quiz() {
  const [index, setIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [choice, setChoice] = useState<number | null>(null);
  const [finished, setFinished] = useState(false);

  const question = QUESTIONS[index];
  const last = index + 1 === QUESTIONS.length;

  function answer(i: number) {
    if (choice !== null) return;
    setChoice(i);
    if (i === question.ans) setScore((s) => s + 1);
  }

  function advance() {
    if (last) return setFinished(true);
    setIndex((n) => n + 1);
    setChoice(null);
  }

  function reset() {
    setIndex(0);
    setScore(0);
    setChoice(null);
    setFinished(false);
  }

  if (finished) {
    return (
      <div aria-live="polite">
        <p className="text-[clamp(3rem,8vw,5.5rem)] font-black leading-none tracking-[-0.045em]">
          {score} of {QUESTIONS.length}
        </p>
        <p className="mb-6 mt-3 text-xl">
          {score === QUESTIONS.length ? "You got every one right." : "The guides above cover the ones you missed."}
        </p>
        <button type="button" onClick={reset} className="btn-light">
          Start again
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-3xl">
      <p className="text-[#f3cfdb]">
        Question {index + 1} of {QUESTIONS.length}
      </p>
      <h3 className="mb-6 mt-1 text-3xl">{question.q}</h3>
      <div className="grid gap-3 sm:grid-cols-2">
        {question.opts.map((opt, i) => {
          const answered = choice !== null;
          const right = answered && i === question.ans;
          const wrong = answered && i === choice && !right;
          return (
            <button
              key={opt}
              type="button"
              onClick={() => answer(i)}
              disabled={answered}
              className={`flex min-h-[56px] items-center justify-between gap-3 rounded-[6px] border-2 px-4 text-left text-lg font-semibold ${
                right
                  ? "border-[#ffc9d2] bg-[#ffc9d2] text-[#35102f]"
                  : wrong
                    ? "border-[#ffc9d2] line-through decoration-2"
                    : answered
                      ? "border-white/25 text-white/70"
                      : "border-white/45 hover:border-[#ffc9d2] hover:bg-white/10"
              }`}
            >
              {opt}
              {right && <Icon name="check" />}
              {wrong && <Icon name="close" />}
            </button>
          );
        })}
      </div>
      <div aria-live="polite" className="mt-6 min-h-[7rem]">
        {choice !== null && (
          <>
            <p className="mb-4 text-lg">
              <strong>{choice === question.ans ? "Right." : "Not quite."}</strong> {question.exp}
            </p>
            <button type="button" onClick={advance} className="btn-light">
              {last ? "See the result" : "Next question"}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
