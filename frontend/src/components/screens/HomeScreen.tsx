import { useState, useEffect } from 'react';
import type { QuizConfig, QuestionType, GameMode } from '../../types';
import { RegionSearch } from '../ui/RegionSearch';
import { HelpModal } from '../ui/HelpModal';
import { MapRegionPicker } from '../ui/MapRegionPicker';
import { AccountPill } from '../ui/AccountPill';
import { HelpInfo } from '../ui/HelpInfo';
import { DialogGeneric } from '../ui/DialogGeneric';
import { TaxonomicSelectionView } from './TaxonomicSelectionView';
import { EMPTY_SELECTION, selectionForTypes } from '../../lib/lifeListSelection';
import type { LifeListSelection } from '../../lib/lifeListSelection';

interface Props {
  initialConfig: QuizConfig;
  isDesktop: boolean;
  onStart: (config: QuizConfig) => void;
  onProgress: () => void;
  onSightings: () => void;
  onSettings: () => void;
  onFriends: () => void;
  hasPendingInvites: boolean;
  onNotifications: () => void;
  hasUnreadNotifications: boolean;
  userEmail?: string | null;
  onAuthClick: () => void;
  onSignOut: () => void;
  onQuizPrefsChange: (prefs: { questionTypes: QuestionType[]; mode: GameMode; questionsPerRound: number; groupId: string; regionCode: string }) => void;
  initialSelection: LifeListSelection;
  onSelectionChange: (selection: LifeListSelection) => void;
}

const QUESTION_TYPES: { value: QuestionType; label: string }[] = [
  { value: 'song',   label: 'Song / Call' },
  { value: 'image',  label: 'Photo' },
  { value: 'latin',  label: 'Latin Name' },
  { value: 'family', label: 'Bird Family' },
  { value: 'order',  label: 'Bird Order' },
  { value: 'sono',   label: 'Spectrogram' },
];

export function HomeScreen({ initialConfig, isDesktop, onStart, onProgress, onSightings, onSettings, onFriends, hasPendingInvites, onNotifications, hasUnreadNotifications, userEmail, onAuthClick, onSignOut, onQuizPrefsChange, initialSelection, onSelectionChange }: Props) {
  const [regionCode, setRegionCode] = useState(initialConfig.regionCode);
  const [selectedTypes, setSelectedTypes] = useState<QuestionType[]>(initialConfig.questionTypes);
  const [mode, setMode] = useState<GameMode>(initialConfig.mode);
  const [questionsPerRound, setQuestionsPerRound] = useState(initialConfig.questionsPerRound);
  const [regionDisplayName, setRegionDisplayName] = useState<string | undefined>(undefined);
  const [showHelp, setShowHelp] = useState(false);
  const [showMap, setShowMap] = useState(false);
  const [showRandomWarning, setShowRandomWarning] = useState(false);
  const [selection, setSelection] = useState<LifeListSelection>(initialSelection);
  const [flipNotice, setFlipNotice] = useState<string | null>(null);
  const [showSelectionView, setShowSelectionView] = useState(false);

  // Sync local state when config is updated externally (e.g. cloud download on sign-in)
  useEffect(() => {
    setSelectedTypes(initialConfig.questionTypes);
    setMode(initialConfig.mode);
    setQuestionsPerRound(initialConfig.questionsPerRound);
    if (isDesktop) setRegionCode(initialConfig.regionCode);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialConfig]);

  useEffect(() => {
    setSelection(initialSelection);
  }, [initialSelection]);

  const usingSelections = selection.selectionMode === 'custom';

  const notify = (patch: Partial<{ questionTypes: QuestionType[]; mode: GameMode; questionsPerRound: number; regionCode: string }>) => {
    onQuizPrefsChange({
      questionTypes: selectedTypes, mode, questionsPerRound, groupId: 'all', regionCode,
      ...patch,
    });
  };

  const toggleType = (type: QuestionType) => {
    const next = selectedTypes.includes(type)
      ? selectedTypes.length > 1 ? selectedTypes.filter(t => t !== type) : selectedTypes
      : [...selectedTypes, type];
    setSelectedTypes(next);
    // App applies the same rule when it saves the new types; this keeps the screen in step.
    const nextSelection = selectionForTypes(selection, next);
    if (nextSelection.selectionMode !== selection.selectionMode) {
      const madeFor = QUESTION_TYPES.filter(t => selection.selectionTypes.includes(t.value)).map(t => t.label).join(' + ');
      setFlipNotice(`Switched to All Birds - your selections were made for ${madeFor}.`);
    }
    setSelection(nextSelection);
    notify({ questionTypes: next });
  };

  const handleStart = () => {
    onStart({ regionCode: isDesktop ? regionCode : initialConfig.regionCode, questionTypes: selectedTypes, mode, questionsPerRound, groupId: 'all' });
  };

  const handleSelectAllBirds = () => {
    setFlipNotice(null);
    setSelection(EMPTY_SELECTION);
    onSelectionChange(EMPTY_SELECTION);
  };

  return (
    <div className="h-dvh overflow-y-auto flex flex-col p-3 sm:p-6">
      <div className="w-full max-w-md mx-auto flex flex-col flex-1 min-h-0">

        {/* Header */}
        <div className={`text-center relative pb-4 shrink-0 ${showSelectionView ? 'hidden' : ''}`}>
          <button
            onClick={() => setShowHelp(true)}
            className="absolute right-0 top-0 w-8 h-8 rounded-full border border-slate-300 text-slate-500 hover:bg-slate-100 text-sm font-semibold"
            aria-label="Help"
          >
            ?
          </button>
          <div className="absolute left-0 top-0">
            <AccountPill userEmail={userEmail} onAuthClick={onAuthClick} onSignOut={onSignOut} />
          </div>
          <button
            onClick={onSettings}
            className="absolute right-10 top-0 w-8 h-8 rounded-full border border-slate-300 text-slate-500 hover:bg-slate-100 text-sm"
            aria-label="Settings"
          >
            ⚙
          </button>
          <div className="absolute right-20 top-0">
            <button
              onClick={onFriends}
              className="w-8 h-8 rounded-full border border-slate-300 text-slate-500 hover:bg-slate-100 flex items-center justify-center relative"
              aria-label="Friends"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4">
                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
                <circle cx="9" cy="7" r="4"/>
                <path d="M23 21v-2a4 4 0 0 0-3-3.87"/>
                <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
              </svg>
              {hasPendingInvites && (
                <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-red-500 border-2 border-white" />
              )}
            </button>
          </div>
          {/* Notifications / mail icon */}
          <div className="absolute right-[7.5rem] top-0">
            <button
              onClick={onNotifications}
              className="w-8 h-8 rounded-full border border-slate-300 text-slate-500 hover:bg-slate-100 flex items-center justify-center relative"
              aria-label="Notifications"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4">
                <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/>
                <polyline points="22,6 12,13 2,6"/>
              </svg>
              {hasUnreadNotifications && (
                <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-red-500 border-2 border-white" />
              )}
            </button>
          </div>
          <img src="/BurdyNotebook.png" alt="" className="h-16 w-auto mx-auto" />
          <h1 className="text-4xl font-bold text-forest-800">BurdyGurdy</h1>
          <p className="text-slate-500 mt-2">Learn the birds you live with</p>
        </div>

        {/* Card - grows to fill remaining height; sections flex apart */}
        <div className={`bg-white rounded-2xl shadow-sm border border-slate-200 flex flex-col flex-1 min-h-0 ${showSelectionView ? 'overflow-hidden' : 'px-6 py-6'}`}>
          {showSelectionView && (
            <TaxonomicSelectionView
              initialPrefs={selection}
              questionTypes={selectedTypes}
              regionCode={isDesktop ? regionCode : initialConfig.regionCode}
              recentDays={initialConfig.recentDays ?? 1}
              onSave={next => { setSelection(next); setShowSelectionView(false); onSelectionChange(next); }}
              onClose={() => setShowSelectionView(false)}
            />
          )}
          {!showSelectionView && <>

          {/* Region - desktop only; mobile sets region in Settings */}
          {isDesktop && (<>
          <div className="shrink-0">
            <div className="flex items-center gap-2 mb-1">
              <HelpInfo id="region" />
              <label className="text-sm font-semibold text-slate-700">Region</label>
            </div>
            <div className="flex gap-2">
              <div className="flex-1">
                <RegionSearch value={regionCode} onChange={c => { setRegionCode(c); setRegionDisplayName(undefined); notify({ regionCode: c }); }} displayName={regionDisplayName} />
              </div>
              <button
                onClick={() => setShowMap(true)}
                className="shrink-0 px-3 py-2 rounded-xl border border-slate-300 hover:border-forest-400 hover:bg-forest-50 text-slate-600 text-sm font-medium transition-colors"
                title="Pick region on map"
              >
                🗺 Map
              </button>
            </div>
          </div>
          <div className="flex-1 min-h-4" />
          </>)}

          {/* Buttons */}
          <div className="shrink-0 flex gap-2">
            <button
              onClick={handleStart}
              disabled={selectedTypes.length === 0 || !regionCode}
              className="flex-1 py-2 rounded-xl bg-forest-600 hover:bg-forest-700 text-white font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Play
            </button>
            <div className="flex-1 flex flex-col gap-2">
              <button
                onClick={onProgress}
                className="flex-1 py-1 rounded-xl border-2 border-slate-300 hover:border-slate-400 text-slate-700 text-sm font-semibold transition-colors"
              >
                Life List
              </button>
              <button
                onClick={onSightings}
                className="flex-1 py-1 rounded-xl border-2 border-slate-300 hover:border-slate-400 text-slate-700 text-sm font-semibold transition-colors"
              >
                Sightings
              </button>
            </div>
          </div>

          {/* Questions per round */}
          <div className="shrink-0 mt-3">
            <div className="flex items-center gap-2 mb-1">
              <HelpInfo id="questionsPerRound" />
              <label className="text-sm font-semibold text-slate-700">
                Questions per Round: <span className="text-forest-700">{questionsPerRound}</span>
              </label>
            </div>
            <input
              type="range"
              min={5}
              max={25}
              step={5}
              value={questionsPerRound}
              onChange={e => { const v = Number(e.target.value); setQuestionsPerRound(v); notify({ questionsPerRound: v }); }}
              className="w-full accent-forest-600"
            />
          </div>
          <div className="flex-1 min-h-4" />

          {/* Question types */}
          <div className="shrink-0">
            <div className="flex items-center gap-2 mb-2">
              <HelpInfo id="questionTypes" />
              <label className="text-sm font-semibold text-slate-700">Question Types</label>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {QUESTION_TYPES.map(({ value, label }) => (
                <button
                  key={value}
                  onClick={() => toggleType(value)}
                  className={`px-2 py-1.5 rounded-full text-xs font-medium border transition-colors text-center ${
                    selectedTypes.includes(value)
                      ? 'bg-forest-600 border-forest-600 text-white'
                      : 'bg-white border-slate-300 text-slate-600 hover:border-forest-400'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
          <div className="flex-1 min-h-4" />

          {/* Bird selection */}
          <div className="shrink-0">
            <div className="flex items-center gap-2 mb-2">
              <HelpInfo id="birdGroup" />
              <label className="text-sm font-semibold text-slate-700">Which Birds to Play With</label>
            </div>
            <div className="flex gap-2">
              <button
                onClick={handleSelectAllBirds}
                className={`flex-1 py-2 rounded-xl text-sm font-medium border transition-colors ${
                  !usingSelections
                    ? 'bg-forest-600 border-forest-600 text-white'
                    : 'bg-white border-slate-300 text-slate-600 hover:border-forest-400'
                }`}
              >
                All Birds
              </button>
              <button
                onClick={() => { setFlipNotice(null); setShowSelectionView(true); }}
                className={`flex-1 py-2 rounded-xl text-sm font-medium border transition-colors ${
                  usingSelections
                    ? 'bg-forest-600 border-forest-600 text-white'
                    : 'bg-white border-slate-300 text-slate-600 hover:border-forest-400'
                }`}
              >
                Life List Selections
              </button>
            </div>
            {flipNotice && <p role="status" className="mt-2 text-xs text-amber-700">{flipNotice}</p>}
          </div>
          <div className="flex-1 min-h-4" />

          {/* Mode */}
          <div className="shrink-0">
            <div className="flex items-center gap-2 mb-2">
              <HelpInfo id="learningMode" />
              <label className="text-sm font-semibold text-slate-700">Learning Mode</label>
            </div>
            <div className="flex gap-2">
              {(['adaptive', 'random'] as GameMode[]).map(m => (
                <button
                  key={m}
                  disabled={usingSelections}
                  onClick={() => {
                    if (m === 'random' && mode !== 'random') {
                      setShowRandomWarning(true);
                    } else {
                      setMode(m); notify({ mode: m });
                    }
                  }}
                  className={`flex-1 py-2 rounded-lg text-sm font-medium border transition-colors capitalize disabled:opacity-40 disabled:pointer-events-none ${
                    mode === m
                      ? 'bg-sky-600 border-sky-600 text-white'
                      : 'bg-white border-slate-300 text-slate-600 hover:border-sky-400'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
            {usingSelections && (
              <p className="mt-2 text-xs text-slate-500">Life List Selections are asked in random order. Your progress still counts.</p>
            )}
          </div>

          <p className="text-center text-xs text-slate-400 pt-4">
            <a href="/privacy.html" target="_blank" rel="noopener noreferrer" className="hover:text-slate-600 underline">Privacy Policy</a>
          </p>
          </>}
        </div>
      </div>

      {showHelp && <HelpModal onClose={() => setShowHelp(false)} />}
      {isDesktop && showMap && (
        <MapRegionPicker
          onSelect={(code, name) => { setRegionCode(code); setRegionDisplayName(name); notify({ regionCode: code }); }}
          onClose={() => setShowMap(false)}
        />
      )}
      {showRandomWarning && (
        <DialogGeneric
          dialogId="randomWarning"
          onConfirm={() => { setMode('random'); notify({ mode: 'random' }); setShowRandomWarning(false); }}
          onCancel={() => setShowRandomWarning(false)}
        />
      )}
    </div>
  );
}
