import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  AlertTriangle,
  CheckCircle2,
  GraduationCap,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import { getTrainingBank } from '../data/registry';
import { cn, tText } from '../lib/utils';

export const TrainingPage: React.FC = () => {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const bank = getTrainingBank();

  const [tab, setTab] = useState<'quiz' | 'hazard'>('quiz');

  // Quiz state
  const [quizIdx, setQuizIdx] = useState<number>(0);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [submittedQuiz, setSubmittedQuiz] = useState<boolean>(false);
  const [quizScore, setQuizScore] = useState<number>(0);

  // Hazard Spotter state
  const [scenarioIdx, setScenarioIdx] = useState<number>(0);
  const [flaggedSteps, setFlaggedSteps] = useState<Set<number>>(new Set());
  const [gradedScenario, setGradedScenario] = useState<boolean>(false);

  const currentQuiz = bank.quizzes[quizIdx];
  const currentScenario = bank.hazardScenarios[scenarioIdx];

  const handleQuizSubmit = () => {
    if (!currentQuiz || !selectedOption || submittedQuiz) return;
    setSubmittedQuiz(true);
    if (selectedOption === currentQuiz.correctOptionId) {
      setQuizScore((s) => s + 1);
    }
  };

  const handleNextQuiz = () => {
    setSelectedOption(null);
    setSubmittedQuiz(false);
    setQuizIdx((idx) => (idx + 1) % bank.quizzes.length);
  };

  const handleResetQuiz = () => {
    setQuizIdx(0);
    setSelectedOption(null);
    setSubmittedQuiz(false);
    setQuizScore(0);
  };

  const toggleStepFlag = (stepNumber: number) => {
    if (gradedScenario) return;
    setFlaggedSteps((prev) => {
      const next = new Set(prev);
      if (next.has(stepNumber)) next.delete(stepNumber);
      else next.add(stepNumber);
      return next;
    });
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
        <h1 className="text-xl sm:text-2xl font-bold flex items-center gap-2">
          <GraduationCap className="w-6 h-6 text-emerald-600" />
          {t('training.title')}
        </h1>
        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
          {t('training.subtitle')}
        </p>

        <div className="flex flex-wrap gap-2 pt-1">
          <button
            type="button"
            onClick={() => setTab('quiz')}
            className={cn(
              'px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-colors cursor-pointer',
              tab === 'quiz'
                ? 'bg-sky-600 text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
            )}
          >
            {t('training.tabQuiz')} ({bank.quizzes.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('hazard')}
            className={cn(
              'px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-colors cursor-pointer',
              tab === 'hazard'
                ? 'bg-amber-600 text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
            )}
          >
            {t('training.tabHazard')} ({bank.hazardScenarios.length})
          </button>
        </div>
      </section>

      {/* MODE 1: QUIZ */}
      {tab === 'quiz' && currentQuiz && (
        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2">
              <span className="font-mono font-bold px-2.5 py-1 rounded bg-slate-100 dark:bg-slate-800">
                #{quizIdx + 1} / {bank.quizzes.length}
              </span>
              <span className="uppercase font-bold px-2.5 py-1 rounded bg-sky-50 dark:bg-sky-950 text-sky-700 dark:text-sky-300">
                {currentQuiz.difficulty}
              </span>
            </div>
            <div className="flex items-center gap-3">
              <span className="font-bold text-emerald-700 dark:text-emerald-400">
                {t('training.scoreLabel')}: {quizScore} / {bank.quizzes.length}
              </span>
              <button
                type="button"
                onClick={handleResetQuiz}
                className="inline-flex items-center gap-1 text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {t('training.resetQuiz')}
              </button>
            </div>
          </div>

          <h2 className="text-base sm:text-lg font-bold leading-relaxed">
            {tText(currentQuiz.prompt, lang)}
          </h2>

          <div className="space-y-2.5">
            {currentQuiz.options.map((opt) => {
              const isChosen = selectedOption === opt.id;
              const isCorrect = opt.id === currentQuiz.correctOptionId;
              return (
                <button
                  key={opt.id}
                  type="button"
                  disabled={submittedQuiz}
                  onClick={() => setSelectedOption(opt.id)}
                  className={cn(
                    'w-full text-left p-3.5 rounded-xl border text-xs sm:text-sm font-medium transition-colors cursor-pointer flex items-start gap-2.5',
                    submittedQuiz && isCorrect
                      ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-950 dark:text-emerald-100'
                      : submittedQuiz && isChosen && !isCorrect
                      ? 'border-rose-500 bg-rose-50 dark:bg-rose-950/50 text-rose-950 dark:text-rose-100'
                      : isChosen
                      ? 'border-sky-500 bg-sky-50 dark:bg-sky-950/50'
                      : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-950'
                  )}
                >
                  <span className="font-mono font-bold uppercase shrink-0">
                    [{opt.id}]
                  </span>
                  <span>{tText(opt.text, lang)}</span>
                </button>
              );
            })}
          </div>

          {submittedQuiz && (
            <div
              className={cn(
                'p-4 rounded-xl border text-xs sm:text-sm space-y-1.5',
                selectedOption === currentQuiz.correctOptionId
                  ? 'border-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 dark:border-emerald-800'
                  : 'border-amber-300 bg-amber-50 dark:bg-amber-950/40 dark:border-amber-800'
              )}
            >
              <div className="font-bold flex items-center gap-1.5">
                {selectedOption === currentQuiz.correctOptionId ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span className="text-emerald-800 dark:text-emerald-300">
                      {t('training.correctBadge')}
                    </span>
                  </>
                ) : (
                  <>
                    <XCircle className="w-4 h-4 text-rose-600" />
                    <span className="text-rose-800 dark:text-rose-300">
                      {t('training.incorrectBadge')}
                    </span>
                  </>
                )}
              </div>
              <p className="leading-relaxed">{tText(currentQuiz.explanation, lang)}</p>
            </div>
          )}

          <div className="flex items-center gap-3">
            {!submittedQuiz ? (
              <button
                type="button"
                disabled={!selectedOption}
                onClick={handleQuizSubmit}
                className="px-5 py-2.5 rounded-xl bg-sky-600 disabled:opacity-40 hover:bg-sky-700 text-white text-xs sm:text-sm font-bold cursor-pointer"
              >
                {t('training.checkAnswer')}
              </button>
            ) : (
              <button
                type="button"
                onClick={handleNextQuiz}
                className="px-5 py-2.5 rounded-xl bg-slate-900 dark:bg-sky-600 text-white text-xs sm:text-sm font-bold cursor-pointer"
              >
                {t('training.nextQuestion')} →
              </button>
            )}
          </div>
        </section>
      )}

      {/* MODE 2: SPOT THE HAZARD */}
      {tab === 'hazard' && currentScenario && (
        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-xs font-bold px-2.5 py-1 rounded bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300">
              SOP #{scenarioIdx + 1} / {bank.hazardScenarios.length}
            </span>
            <div className="flex flex-wrap gap-1">
              {bank.hazardScenarios.map((sc, i) => (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => {
                    setScenarioIdx(i);
                    setFlaggedSteps(new Set());
                    setGradedScenario(false);
                  }}
                  className={cn(
                    'w-7 h-7 rounded-md font-mono text-xs font-bold cursor-pointer',
                    i === scenarioIdx
                      ? 'bg-amber-600 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                  )}
                >
                  {i + 1}
                </button>
              ))}
            </div>
          </div>

          <div>
            <h2 className="text-lg font-bold">{tText(currentScenario.title, lang)}</h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-1">
              {tText(currentScenario.context, lang)}
            </p>
          </div>

          <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 text-xs text-amber-900 dark:text-amber-200">
            {t('training.hazardInstruction')}
          </div>

          <div className="space-y-3">
            {currentScenario.steps.map((step) => {
              const isFlagged = flaggedSteps.has(step.stepNumber);
              return (
                <div
                  key={step.stepNumber}
                  onClick={() => toggleStepFlag(step.stepNumber)}
                  className={cn(
                    'p-4 rounded-xl border transition-all cursor-pointer space-y-2',
                    !gradedScenario && isFlagged
                      ? 'border-amber-500 bg-amber-50/80 dark:bg-amber-950/50 ring-1 ring-amber-500'
                      : !gradedScenario
                      ? 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-950'
                      : step.isViolation && isFlagged
                      ? 'border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/40'
                      : step.isViolation && !isFlagged
                      ? 'border-rose-500 bg-rose-50/70 dark:bg-rose-950/40'
                      : !step.isViolation && isFlagged
                      ? 'border-amber-500 bg-amber-50/60 dark:bg-amber-950/40'
                      : 'border-slate-200 dark:border-slate-800 opacity-80'
                  )}
                >
                  <div className="flex items-start justify-between gap-3 text-xs sm:text-sm">
                    <div className="flex items-start gap-2.5">
                      <span className="font-mono font-bold text-slate-500">
                        #{step.stepNumber}
                      </span>
                      <span className="font-medium">{tText(step.text, lang)}</span>
                    </div>
                    <span className="text-xs font-bold shrink-0">
                      {isFlagged ? '🚩 Flagged' : ''}
                    </span>
                  </div>

                  {gradedScenario && (
                    <div className="pt-2 border-t border-slate-200/70 dark:border-slate-800/70 text-xs">
                      {step.isViolation && isFlagged && (
                        <div className="font-bold text-emerald-700 dark:text-emerald-400 flex items-center gap-1">
                          <CheckCircle2 className="w-4 h-4" />
                          {t('training.violationFound')}
                        </div>
                      )}
                      {step.isViolation && !isFlagged && (
                        <div className="font-bold text-rose-700 dark:text-rose-400 flex items-center gap-1">
                          <AlertTriangle className="w-4 h-4" />
                          {t('training.violationMissed')}
                        </div>
                      )}
                      {!step.isViolation && isFlagged && (
                        <div className="font-bold text-amber-700 dark:text-amber-400">
                          {t('training.falsePositive')}
                        </div>
                      )}
                      {step.violationExplanation && (
                        <p className="mt-1 text-slate-700 dark:text-slate-300 leading-relaxed">
                          {tText(step.violationExplanation, lang)}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="flex items-center gap-3">
            {!gradedScenario ? (
              <button
                type="button"
                onClick={() => setGradedScenario(true)}
                className="px-5 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs sm:text-sm font-bold cursor-pointer"
              >
                {t('training.gradeScenario')}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setFlaggedSteps(new Set());
                  setGradedScenario(false);
                  setScenarioIdx((i) => (i + 1) % bank.hazardScenarios.length);
                }}
                className="px-5 py-2.5 rounded-xl bg-slate-900 dark:bg-sky-600 text-white text-xs sm:text-sm font-bold cursor-pointer"
              >
                {t('training.nextQuestion')} →
              </button>
            )}
          </div>
        </section>
      )}
    </div>
  );
};
