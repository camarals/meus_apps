
import React, { useState, useEffect, useCallback } from 'react';
import { 
  Home, 
  BookOpen, 
  History as HistoryIcon, 
  Settings as SettingsIcon,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  XCircle,
  Timer,
  Award,
  AlertTriangle,
  ArrowLeft,
  RefreshCw,
  Heart
} from 'lucide-react';
import { QUESTION_BANK } from './data/questions';
import { Question, ExamAttempt, UserSettings, Difficulty, ThemeSummary } from './types';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';

// --- Services ---
const STORAGE_KEYS = {
  HISTORY: 'cnh_simulado_history',
  SETTINGS: 'cnh_simulado_settings',
  FAVORITES: 'cnh_simulado_favorites'
};

const saveHistory = (attempt: ExamAttempt) => {
  const history = JSON.parse(localStorage.getItem(STORAGE_KEYS.HISTORY) || '[]');
  history.unshift(attempt);
  localStorage.setItem(STORAGE_KEYS.HISTORY, JSON.stringify(history.slice(0, 50))); // Keep last 50
};

const getHistory = (): ExamAttempt[] => {
  return JSON.parse(localStorage.getItem(STORAGE_KEYS.HISTORY) || '[]');
};

const saveSettings = (settings: UserSettings) => {
  localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
};

const getSettings = (): UserSettings => {
  const saved = localStorage.getItem(STORAGE_KEYS.SETTINGS);
  return saved ? JSON.parse(saved) : { timerEnabled: true, immediateFeedback: false };
};

const toggleFavorite = (questionId: number) => {
  const favs = JSON.parse(localStorage.getItem(STORAGE_KEYS.FAVORITES) || '[]');
  const index = favs.indexOf(questionId);
  if (index > -1) favs.splice(index, 1);
  else favs.push(questionId);
  localStorage.setItem(STORAGE_KEYS.FAVORITES, JSON.stringify(favs));
  return favs;
};

const getFavorites = (): number[] => {
  return JSON.parse(localStorage.getItem(STORAGE_KEYS.FAVORITES) || '[]');
};

// --- Helpers ---
const shuffle = <T,>(array: T[]): T[] => {
  return [...array].sort(() => Math.random() - 0.5);
};

const generateExam = (count: number = 30): Question[] => {
  // Shuffles whole bank and picks first X
  const pool = shuffle(QUESTION_BANK);
  return pool.slice(0, count);
};

// --- UI Components ---

const Button: React.FC<{
  onClick?: () => void;
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  children: React.ReactNode;
  className?: string;
  disabled?: boolean;
}> = ({ onClick, variant = 'primary', children, className = '', disabled = false }) => {
  const styles = {
    primary: 'bg-blue-600 text-white hover:bg-blue-700 shadow-sm disabled:bg-blue-300',
    secondary: 'bg-white text-gray-700 border border-gray-200 hover:bg-gray-50',
    danger: 'bg-red-600 text-white hover:bg-red-700',
    ghost: 'bg-transparent text-gray-500 hover:bg-gray-100'
  };

  return (
    <button
      disabled={disabled}
      onClick={onClick}
      className={`px-6 py-3 rounded-xl font-semibold transition-all active:scale-95 disabled:active:scale-100 ${styles[variant]} ${className}`}
    >
      {children}
    </button>
  );
};

const Card: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className = '' }) => (
  <div className={`bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden ${className}`}>
    {children}
  </div>
);

// --- Main App Views ---

export default function App() {
  const [view, setView] = useState<'home' | 'exam' | 'history' | 'settings' | 'results' | 'review' | 'study'>('home');
  const [currentAttempt, setCurrentAttempt] = useState<ExamAttempt | null>(null);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [settings, setSettings] = useState<UserSettings>(getSettings());
  const [favorites, setFavorites] = useState<number[]>(getFavorites());
  const [timeLeft, setTimeLeft] = useState(1800); // 30 min in seconds
  const [showConfirmFinish, setShowConfirmFinish] = useState(false);

  // --- Handlers ---
  const startNewExam = useCallback(() => {
    const questions = generateExam(30);
    const newAttempt: ExamAttempt = {
      id: Date.now().toString(),
      date: new Date().toISOString(),
      score: 0,
      totalQuestions: 30,
      isApproved: false,
      answers: {},
      questions
    };
    setCurrentAttempt(newAttempt);
    setCurrentQuestionIndex(0);
    setTimeLeft(1800);
    setView('exam');
  }, []);

  // Fix: Wrapped selectOption in useCallback and removed the syntax error that caused redeclaration issues
  const selectOption = useCallback((option: string) => {
    if (!currentAttempt) return;
    const newAttempt = { ...currentAttempt };
    newAttempt.answers[currentAttempt.questions[currentQuestionIndex].id] = option;
    setCurrentAttempt(newAttempt);
  }, [currentAttempt, currentQuestionIndex]);

  const finishExam = () => {
    if (!currentAttempt) return;
    let correct = 0;
    currentAttempt.questions.forEach(q => {
      if (currentAttempt.answers[q.id] === q.correctAnswer) {
        correct++;
      }
    });

    const finalAttempt = {
      ...currentAttempt,
      score: correct,
      isApproved: correct >= 25
    };

    saveHistory(finalAttempt);
    setCurrentAttempt(finalAttempt);
    setView('results');
    setShowConfirmFinish(false);
  };

  const handleToggleFavorite = (id: number) => {
    const updated = toggleFavorite(id);
    setFavorites(updated);
  };

  // Timer Effect
  useEffect(() => {
    let interval: any;
    if (view === 'exam' && settings.timerEnabled && timeLeft > 0) {
      interval = setInterval(() => {
        setTimeLeft(prev => prev - 1);
      }, 1000);
    } else if (timeLeft === 0 && view === 'exam') {
      finishExam();
    }
    return () => clearInterval(interval);
  }, [view, timeLeft, settings.timerEnabled]);

  // --- Renderers ---

  const renderHome = () => (
    <div className="max-w-md mx-auto pt-10 px-6 space-y-8">
      <div className="text-center space-y-2">
        <div className="w-20 h-20 bg-blue-600 rounded-3xl flex items-center justify-center mx-auto shadow-lg shadow-blue-200">
          <BookOpen className="w-10 h-10 text-white" />
        </div>
        <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight">Simulado CNH</h1>
        <p className="text-gray-500 font-medium">Prepare-se para a prova do DETRAN</p>
      </div>

      <div className="space-y-4">
        <Button onClick={startNewExam} className="w-full flex items-center justify-center gap-3 h-16">
          <RefreshCw className="w-5 h-5" /> Iniciar Simulado (30 Questões)
        </Button>
        <Button onClick={() => setView('history')} variant="secondary" className="w-full flex items-center justify-center gap-3 h-16">
          <HistoryIcon className="w-5 h-5" /> Meu Histórico
        </Button>
        <div className="grid grid-cols-2 gap-4">
          <Button onClick={() => setView('settings')} variant="secondary" className="flex items-center justify-center gap-2 py-4">
            <SettingsIcon className="w-5 h-5" /> Ajustes
          </Button>
          <Button onClick={() => {}} variant="secondary" className="flex items-center justify-center gap-2 py-4 opacity-50 cursor-not-allowed">
            <Heart className="w-5 h-5" /> Favoritas
          </Button>
        </div>
      </div>

      <Card className="p-6 bg-blue-50 border-blue-100">
        <div className="flex items-start gap-4">
          <AlertTriangle className="w-6 h-6 text-blue-600 flex-shrink-0" />
          <div className="space-y-1">
            <p className="font-bold text-blue-900">Regras de Aprovação</p>
            <p className="text-sm text-blue-700 leading-relaxed">
              Você terá 30 questões sorteadas aleatoriamente. Para ser aprovado, precisa de no mínimo <b>25 acertos</b>.
            </p>
          </div>
        </div>
      </Card>
    </div>
  );

  const renderExam = () => {
    if (!currentAttempt) return null;
    const q = currentAttempt.questions[currentQuestionIndex];
    const progress = ((currentQuestionIndex + 1) / 30) * 100;
    const minutes = Math.floor(timeLeft / 60);
    const seconds = timeLeft % 60;

    return (
      <div className="min-h-screen flex flex-col max-w-2xl mx-auto px-4 py-6">
        {/* Header Sticky */}
        <div className="sticky top-0 bg-white/80 backdrop-blur-md z-10 py-4 -mx-4 px-4 space-y-4 border-b border-gray-100 mb-6">
          <div className="flex items-center justify-between">
            <button onClick={() => setView('home')} className="p-2 hover:bg-gray-100 rounded-full transition-colors">
              <ChevronLeft className="w-6 h-6" />
            </button>
            <div className="flex flex-col items-center">
              <span className="text-xs font-bold text-gray-400 uppercase tracking-widest">Questão</span>
              <span className="text-lg font-extrabold text-gray-900">{currentQuestionIndex + 1}/30</span>
            </div>
            {settings.timerEnabled ? (
              <div className={`flex items-center gap-2 px-3 py-1 rounded-full font-mono font-bold ${timeLeft < 300 ? 'bg-red-100 text-red-600' : 'bg-gray-100 text-gray-600'}`}>
                <Timer className="w-4 h-4" />
                {String(minutes).padStart(2, '0')}:{String(seconds).padStart(2, '0')}
              </div>
            ) : <div className="w-10"></div>}
          </div>
          <div className="h-1.5 w-full bg-gray-100 rounded-full overflow-hidden">
            <div 
              className="h-full bg-blue-600 transition-all duration-500 ease-out" 
              style={{ width: `${progress}%` }} 
            />
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 space-y-6 pb-24">
          <div className="flex justify-between items-start gap-4">
            <div className="space-y-3">
              <div className="flex gap-2">
                <span className="px-2 py-0.5 bg-blue-100 text-blue-700 rounded text-[10px] font-bold uppercase tracking-wider">
                  {q.module}
                </span>
                <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                  q.difficulty === Difficulty.EASY ? 'bg-green-100 text-green-700' :
                  q.difficulty === Difficulty.MEDIUM ? 'bg-orange-100 text-orange-700' : 'bg-red-100 text-red-700'
                }`}>
                  {q.difficulty}
                </span>
              </div>
              <h2 className="text-xl font-bold leading-tight text-gray-800">
                {q.text}
              </h2>
            </div>
            <button 
              onClick={() => handleToggleFavorite(q.id)}
              className={`p-2 rounded-xl border transition-colors ${favorites.includes(q.id) ? 'bg-red-50 border-red-200 text-red-600' : 'bg-white border-gray-200 text-gray-400'}`}
            >
              <Heart className="w-6 h-6" fill={favorites.includes(q.id) ? "currentColor" : "none"} />
            </button>
          </div>

          <div className="space-y-3">
            {q.options.map((option, idx) => {
              const letter = String.fromCharCode(65 + idx);
              const isSelected = currentAttempt.answers[q.id] === option;
              
              return (
                <button
                  key={idx}
                  onClick={() => selectOption(option)}
                  className={`w-full text-left p-4 rounded-2xl border-2 transition-all flex items-start gap-4 group ${
                    isSelected 
                      ? 'border-blue-600 bg-blue-50 shadow-md ring-4 ring-blue-100' 
                      : 'border-gray-200 bg-white hover:border-gray-300'
                  }`}
                >
                  <span className={`flex-shrink-0 w-8 h-8 rounded-lg flex items-center justify-center font-bold text-sm transition-colors ${
                    isSelected ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-500 group-hover:bg-gray-200'
                  }`}>
                    {letter}
                  </span>
                  <span className={`font-medium leading-relaxed ${isSelected ? 'text-blue-900' : 'text-gray-700'}`}>
                    {option}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Footer Controls */}
        <div className="fixed bottom-0 left-0 right-0 p-4 bg-white/80 backdrop-blur-md border-t border-gray-100 z-10">
          <div className="max-w-2xl mx-auto flex gap-3">
            <Button 
              variant="secondary" 
              className="flex-1" 
              onClick={() => setCurrentQuestionIndex(prev => Math.max(0, prev - 1))}
              disabled={currentQuestionIndex === 0}
            >
              Anterior
            </Button>
            {currentQuestionIndex === 29 ? (
              <Button className="flex-[2]" onClick={() => setShowConfirmFinish(true)}>
                Finalizar Prova
              </Button>
            ) : (
              <Button 
                className="flex-[2]" 
                onClick={() => setCurrentQuestionIndex(prev => Math.min(29, prev + 1))}
              >
                Próxima
              </Button>
            )}
          </div>
        </div>

        {/* Finish Modal */}
        {showConfirmFinish && (
          <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-6 backdrop-blur-sm">
            <Card className="max-w-sm w-full p-8 space-y-6 text-center">
              <div className="w-20 h-20 bg-orange-100 text-orange-600 rounded-full flex items-center justify-center mx-auto">
                <AlertTriangle className="w-10 h-10" />
              </div>
              <div className="space-y-2">
                <h3 className="text-2xl font-bold">Finalizar Simulado?</h3>
                <p className="text-gray-500">
                  {Object.keys(currentAttempt.answers).length < 30 
                    ? `Você ainda não respondeu ${30 - Object.keys(currentAttempt.answers).length} questões.`
                    : "Você respondeu todas as questões. Deseja ver seus resultados?"}
                </p>
              </div>
              <div className="flex flex-col gap-3">
                <Button onClick={finishExam} className="w-full">Sim, finalizar agora</Button>
                <Button variant="ghost" onClick={() => setShowConfirmFinish(false)} className="w-full">Continuar Prova</Button>
              </div>
            </Card>
          </div>
        )}
      </div>
    );
  };

  const renderResults = () => {
    if (!currentAttempt) return null;
    const data = [
      { name: 'Acertos', value: currentAttempt.score },
      { name: 'Erros', value: currentAttempt.totalQuestions - currentAttempt.score }
    ];
    const COLORS = ['#16a34a', '#dc2626'];

    return (
      <div className="max-w-md mx-auto px-6 py-10 space-y-8 pb-32">
        <div className="text-center space-y-4">
          <div className={`w-24 h-24 rounded-full flex items-center justify-center mx-auto shadow-xl ${
            currentAttempt.isApproved ? 'bg-green-500 text-white' : 'bg-red-500 text-white'
          }`}>
            {currentAttempt.isApproved ? <Award className="w-12 h-12" /> : <XCircle className="w-12 h-12" />}
          </div>
          <div>
            <h2 className="text-4xl font-black">{currentAttempt.isApproved ? 'APROVADO!' : 'REPROVADO'}</h2>
            <p className="text-gray-500 font-medium mt-1">
              {currentAttempt.isApproved 
                ? 'Parabéns! Você atingiu a meta mínima necessária.' 
                : 'Não foi desta vez. Continue estudando e tente novamente.'}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <Card className="p-4 text-center border-green-100 bg-green-50">
            <p className="text-xs font-bold text-green-600 uppercase tracking-wider">Acertos</p>
            <p className="text-3xl font-black text-green-700">{currentAttempt.score}</p>
          </Card>
          <Card className="p-4 text-center border-red-100 bg-red-50">
            <p className="text-xs font-bold text-red-600 uppercase tracking-wider">Erros</p>
            <p className="text-3xl font-black text-red-700">{currentAttempt.totalQuestions - currentAttempt.score}</p>
          </Card>
        </div>

        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={data}
                innerRadius={60}
                outerRadius={80}
                paddingAngle={5}
                dataKey="value"
              >
                {data.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>

        <div className="space-y-4">
          <Button onClick={() => setView('review')} variant="secondary" className="w-full flex items-center justify-center gap-2">
            <BookOpen className="w-5 h-5" /> Revisar Questões
          </Button>
          <Button onClick={startNewExam} className="w-full flex items-center justify-center gap-2">
            <RefreshCw className="w-5 h-5" /> Novo Simulado
          </Button>
          <Button onClick={() => setView('home')} variant="ghost" className="w-full">
            Voltar para o Início
          </Button>
        </div>
      </div>
    );
  };

  const renderReview = () => {
    if (!currentAttempt) return null;
    return (
      <div className="max-w-2xl mx-auto px-4 py-10 space-y-10">
        <div className="flex items-center gap-4 mb-4">
          <button onClick={() => setView('results')} className="p-2 hover:bg-gray-100 rounded-full">
            <ArrowLeft className="w-6 h-6" />
          </button>
          <h2 className="text-2xl font-bold">Revisão da Prova</h2>
        </div>

        {currentAttempt.questions.map((q, idx) => {
          const selected = currentAttempt.answers[q.id];
          const isCorrect = selected === q.correctAnswer;
          
          return (
            <Card key={q.id} className={`p-6 space-y-4 border-l-8 ${isCorrect ? 'border-l-green-500' : 'border-l-red-500'}`}>
              <div className="flex justify-between items-start">
                <span className="text-sm font-bold text-gray-400">QUESTÃO {idx + 1}</span>
                {isCorrect ? <CheckCircle2 className="w-5 h-5 text-green-500" /> : <XCircle className="w-5 h-5 text-red-500" />}
              </div>
              <p className="font-bold text-lg">{q.text}</p>
              
              <div className="space-y-2">
                <div className={`p-3 rounded-lg text-sm ${isCorrect ? 'bg-green-50 text-green-800 border border-green-200' : 'bg-red-50 text-red-800 border border-red-200'}`}>
                  <b>Sua resposta:</b> {selected || '(Não respondida)'}
                </div>
                {!isCorrect && (
                  <div className="p-3 rounded-lg text-sm bg-green-50 text-green-800 border border-green-200">
                    <b>Resposta correta:</b> {q.correctAnswer}
                  </div>
                )}
              </div>

              <div className="p-4 bg-gray-50 rounded-xl text-sm border border-gray-100 italic text-gray-600">
                <p><b>Comentário:</b> {q.explanation}</p>
              </div>
            </Card>
          );
        })}

        <div className="sticky bottom-6 left-0 right-0 flex justify-center p-4">
          <Button onClick={() => setView('home')} className="shadow-2xl">Voltar ao Início</Button>
        </div>
      </div>
    );
  };

  const renderHistory = () => {
    const history = getHistory();
    return (
      <div className="max-w-md mx-auto px-4 py-10 space-y-6">
        <div className="flex items-center gap-4">
          <button onClick={() => setView('home')} className="p-2 hover:bg-gray-100 rounded-full">
            <ArrowLeft className="w-6 h-6" />
          </button>
          <h2 className="text-2xl font-bold text-gray-900">Histórico de Provas</h2>
        </div>

        {history.length === 0 ? (
          <div className="text-center py-20 space-y-4">
            <div className="w-16 h-16 bg-gray-100 text-gray-400 rounded-full flex items-center justify-center mx-auto">
              <HistoryIcon className="w-8 h-8" />
            </div>
            <p className="text-gray-500">Você ainda não realizou simulados.</p>
            <Button onClick={startNewExam}>Fazer primeiro simulado</Button>
          </div>
        ) : (
          <div className="space-y-4">
            {history.map((h) => (
              <Card key={h.id} className="p-4 flex items-center justify-between group">
                <div className="flex items-center gap-4">
                  <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${h.isApproved ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600'}`}>
                    {h.isApproved ? <CheckCircle2 className="w-6 h-6" /> : <XCircle className="w-6 h-6" />}
                  </div>
                  <div>
                    <p className="font-bold text-gray-900">{h.score} de {h.totalQuestions} acertos</p>
                    <p className="text-xs text-gray-400 font-medium">{new Date(h.date).toLocaleDateString('pt-BR')} às {new Date(h.date).toLocaleTimeString('pt-BR', {hour: '2-digit', minute: '2-digit'})}</p>
                  </div>
                </div>
                <div className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${h.isApproved ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                  {h.isApproved ? 'Aprovado' : 'Reprovado'}
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    );
  };

  const renderSettings = () => (
    <div className="max-w-md mx-auto px-4 py-10 space-y-8">
      <div className="flex items-center gap-4">
        <button onClick={() => setView('home')} className="p-2 hover:bg-gray-100 rounded-full">
          <ArrowLeft className="w-6 h-6" />
        </button>
        <h2 className="text-2xl font-bold text-gray-900">Configurações</h2>
      </div>

      <div className="space-y-4">
        <Card className="p-2">
          <div className="flex items-center justify-between p-4">
            <div className="space-y-0.5">
              <p className="font-bold text-gray-800">Cronômetro</p>
              <p className="text-xs text-gray-500">Exibir tempo restante (30 min)</p>
            </div>
            <button 
              onClick={() => {
                const ns = { ...settings, timerEnabled: !settings.timerEnabled };
                setSettings(ns);
                saveSettings(ns);
              }}
              className={`w-12 h-6 rounded-full transition-colors relative ${settings.timerEnabled ? 'bg-blue-600' : 'bg-gray-300'}`}
            >
              <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-transform ${settings.timerEnabled ? 'translate-x-7' : 'translate-x-1'}`} />
            </button>
          </div>
          <div className="border-t border-gray-100" />
          <div className="flex items-center justify-between p-4">
            <div className="space-y-0.5">
              <p className="font-bold text-gray-800">Feedback Imediato</p>
              <p className="text-xs text-gray-500">Mostrar acerto/erro após responder</p>
            </div>
            <button 
              onClick={() => {
                const ns = { ...settings, immediateFeedback: !settings.immediateFeedback };
                setSettings(ns);
                saveSettings(ns);
              }}
              className={`w-12 h-6 rounded-full transition-colors relative ${settings.immediateFeedback ? 'bg-blue-600' : 'bg-gray-300'}`}
            >
              <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-transform ${settings.immediateFeedback ? 'translate-x-7' : 'translate-x-1'}`} />
            </button>
          </div>
        </Card>

        <p className="text-xs text-center text-gray-400 font-medium px-4">
          Nota: O modo Simulado Real desativa o feedback imediato por padrão para reproduzir as condições da prova oficial.
        </p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50">
      {view === 'home' && renderHome()}
      {view === 'exam' && renderExam()}
      {view === 'results' && renderResults()}
      {view === 'review' && renderReview()}
      {view === 'history' && renderHistory()}
      {view === 'settings' && renderSettings()}
    </div>
  );
}
