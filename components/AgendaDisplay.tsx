
import React, { useState } from 'react';
import { MeetingAgenda, AgendaItem, Stakeholder } from '../types';
import { Clock, Users, Calendar, ChevronDown, ChevronUp, Plus, Trash2, Sparkles, Link, Check, NotebookPen, Download, Printer, FileText, CheckSquare, Square, Loader2, FileDown } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/Card';
import { Button } from './ui/Button';

interface AgendaDisplayProps {
  agenda: MeetingAgenda;
  onAgendaUpdate?: (agenda: MeetingAgenda) => void;
  onSuggestRoles?: () => void;
  onSuggestSingleRole?: (index: number) => Promise<void>;
  onSuggestItemTopic?: (index: number) => Promise<void>;
  isSuggestingRoles?: boolean;
}

// Helper to format time input (e.g. "1400" -> "2:00 PM", "10" -> "10:00 AM")
const formatTimeInput = (input: string): string | null => {
  const clean = input.trim().toUpperCase().replace(/\s+/g, '');
  if (!clean) return null;

  let hours = 0;
  let minutes = 0;
  let isPm = false;
  let hasMeridiem = false;

  // Regex patterns
  // 1. HH:MM (optional AM/PM) - e.g. 10:30, 10:30PM
  const colonMatch = clean.match(/^(\d{1,2}):(\d{2})(A|P|AM|PM)?$/);
  
  // 2. Military/No Colon - e.g. 1030, 930, 1400 (greedy match ensures last 2 are mins)
  const militaryMatch = clean.match(/^(\d{1,2})(\d{2})(A|P|AM|PM)?$/);
  
  // 3. Simple Hour - e.g. 10, 9, 2p, 10am
  const simpleMatch = clean.match(/^(\d{1,2})(A|P|AM|PM)?$/);

  if (colonMatch) {
    hours = parseInt(colonMatch[1], 10);
    minutes = parseInt(colonMatch[2], 10);
    if (colonMatch[3]) {
      hasMeridiem = true;
      isPm = colonMatch[3].startsWith('P');
    }
  } else if (militaryMatch) {
    hours = parseInt(militaryMatch[1], 10);
    minutes = parseInt(militaryMatch[2], 10);
    if (militaryMatch[3]) {
      hasMeridiem = true;
      isPm = militaryMatch[3].startsWith('P');
    }
  } else if (simpleMatch) {
    hours = parseInt(simpleMatch[1], 10);
    minutes = 0;
    if (simpleMatch[2]) {
      hasMeridiem = true;
      isPm = simpleMatch[2].startsWith('P');
    }
  } else {
    return null;
  }

  // Range validation
  if (hours > 23 || minutes > 59) return null;

  // Normalize logic
  if (hasMeridiem) {
    if (isPm && hours < 12) hours += 12;
    if (!isPm && hours === 12) hours = 0;
  }

  // Construct 12h format string
  const suffix = hours >= 12 ? 'PM' : 'AM';
  let displayH = hours % 12;
  if (displayH === 0) displayH = 12;

  return `${displayH}:${minutes.toString().padStart(2, '0')} ${suffix}`;
};

const validateEmail = (email: string): string | null => {
  if (!email) return null;
  const clean = email.trim();
  
  if (!clean.includes('@')) return "Missing '@' symbol";
  
  const parts = clean.split('@');
  if (parts.length > 2) return "Multiple '@' symbols";
  
  const [local, domain] = parts;
  if (!local) return "Missing username";
  if (!domain) return "Missing domain";
  
  if (!domain.includes('.')) return "Invalid domain (e.g. .com)";
  if (domain.endsWith('.')) return "Domain cannot end with dot";
  
  const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!regex.test(clean)) return "Invalid characters";
  
  return null;
};

const TimelineItem: React.FC<{ 
  item: AgendaItem; 
  hasConnector: boolean;
  onUpdate?: (item: AgendaItem) => void;
  onDelete?: () => void;
  onSuggestTopic?: () => Promise<void>;
  allItems?: AgendaItem[];
}> = ({ item, hasConnector, onUpdate, onDelete, onSuggestTopic, allItems = [] }) => {
  const [isExpanded, setIsExpanded] = useState(true);
  const [showDepSelector, setShowDepSelector] = useState(false);
  const [isTimeError, setIsTimeError] = useState(false);
  const [isSuggestingTopic, setIsSuggestingTopic] = useState(false);

  // Stop propagation for inputs so clicking them doesn't toggle expand/collapse
  const handleInputClick = (e: React.MouseEvent) => e.stopPropagation();

  const handleTimeBlur = () => {
    if (!onUpdate) return;
    const formatted = formatTimeInput(item.time);
    if (formatted) {
      onUpdate({ ...item, time: formatted });
      setIsTimeError(false);
    } else {
      // Allow empty string, otherwise flag error
      if (item.time.trim() === "") {
        setIsTimeError(false);
      } else {
        setIsTimeError(true);
      }
    }
  };

  const toggleDependency = (targetId: string) => {
    if (!onUpdate) return;
    const currentDeps = item.dependencies || [];
    const newDeps = currentDeps.includes(targetId)
      ? currentDeps.filter(id => id !== targetId)
      : [...currentDeps, targetId];
    onUpdate({ ...item, dependencies: newDeps });
  };

  const toggleCompletion = () => {
    if (!onUpdate) return;
    onUpdate({ ...item, completed: !item.completed });
  };

  const handleSuggestClick = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (onSuggestTopic) {
      setIsSuggestingTopic(true);
      await onSuggestTopic();
      setIsSuggestingTopic(false);
    }
  };

  const getDependencyName = (id: string) => {
    return allItems.find(i => i.id === id)?.topic || "Unknown Item";
  };

  const isCompleted = item.completed || false;

  return (
    <div className="relative flex gap-6 pb-8 last:pb-0 break-inside-avoid">
      {/* Timeline Line */}
      {hasConnector && (
        <div className="absolute left-[19px] top-8 bottom-0 w-0.5 bg-zinc-700 print:bg-zinc-300" />
      )}
      
      {/* Timeline Dot */}
      <div className="relative flex-shrink-0 z-10">
        <div className={`w-10 h-10 rounded-full border-2 flex items-center justify-center shadow-[0_0_0_4px_black] print:bg-white print:shadow-none print:border-black transition-colors ${
          isCompleted 
            ? 'bg-zinc-900 border-zinc-600' 
            : 'bg-black border-yellow-400'
        }`}>
          {isCompleted ? (
             <Check size={18} className="text-zinc-500 print:text-black" />
          ) : (
             <Clock size={18} className="text-yellow-400 print:text-black" />
          )}
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 pt-1">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-3">
            {onUpdate ? (
              <input
                type="text"
                aria-label="Edit time"
                value={item.time}
                onChange={(e) => {
                  setIsTimeError(false);
                  onUpdate({...item, time: e.target.value});
                }}
                onBlur={handleTimeBlur}
                onClick={handleInputClick}
                className={`font-mono text-sm font-bold px-2 py-0.5 rounded-sm w-24 text-center focus:outline-none focus:ring-2 focus:ring-white focus:ring-offset-2 focus:ring-offset-black transition-all placeholder-black/50 cursor-text print:bg-transparent print:text-black print:border print:border-black print:p-0 print:w-auto ${
                  isTimeError 
                    ? 'bg-red-600 text-white border border-red-400 animate-pulse' 
                    : isCompleted
                      ? 'bg-zinc-800 text-zinc-400'
                      : 'bg-yellow-400 text-black hover:bg-yellow-300'
                }`}
                placeholder="Time"
              />
            ) : (
              <span className={`font-mono text-sm font-bold px-2 py-0.5 rounded-sm print:bg-white print:text-black print:border print:border-black ${
                isCompleted ? 'bg-zinc-800 text-zinc-400' : 'text-black bg-yellow-400'
              }`}>
                {item.time}
              </span>
            )}

            {onUpdate ? (
              <input
                type="text"
                aria-label="Edit duration"
                value={item.duration}
                onChange={(e) => onUpdate({...item, duration: e.target.value})}
                onClick={handleInputClick}
                className={`w-28 text-xs font-bold uppercase tracking-wider border px-2 py-0.5 rounded-sm focus:outline-none transition-colors placeholder-zinc-600 print:bg-white print:text-black print:border-black ${
                  isCompleted 
                    ? 'bg-black text-zinc-500 border-zinc-800'
                    : 'bg-black text-white border-zinc-700 focus:border-yellow-400'
                }`}
                placeholder="Duration"
              />
            ) : (
              <span className={`text-xs font-bold uppercase tracking-wider border px-2 py-0.5 rounded-sm print:text-black print:border-black ${
                isCompleted ? 'text-zinc-500 border-zinc-800' : 'text-white border-zinc-700'
              }`}>
                {item.duration}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 print:hidden">
             {/* Dependency Indicator / Manager */}
             {onUpdate && (
              <div className="relative">
                <button
                  aria-label="Manage dependencies"
                  aria-expanded={showDepSelector}
                  aria-haspopup="true"
                  onClick={(e) => {
                    e.stopPropagation();
                    setShowDepSelector(!showDepSelector);
                  }}
                  className={`p-1 transition-colors ${
                    (item.dependencies?.length || 0) > 0 
                      ? (isCompleted ? 'text-zinc-600' : 'text-yellow-400') 
                      : 'text-zinc-600 hover:text-white'
                  }`}
                  title="Manage Dependencies"
                >
                  <Link size={18} />
                </button>
                {showDepSelector && (
                  <>
                    <div 
                      className="fixed inset-0 z-40" 
                      onClick={(e) => {
                        e.stopPropagation();
                        setShowDepSelector(false);
                      }} 
                    />
                    <div className="absolute right-0 top-8 z-50 w-64 bg-black border-2 border-white rounded-sm shadow-xl p-2 max-h-60 overflow-y-auto">
                       <p className="text-xs font-bold text-zinc-500 uppercase px-2 mb-2">Prerequisites</p>
                       {allItems.filter(i => i.id !== item.id).length === 0 && (
                         <p className="text-xs text-zinc-500 px-2 italic">No other items available</p>
                       )}
                       {allItems.filter(i => i.id !== item.id).map(other => (
                         <div 
                           key={other.id} 
                           role="button"
                           tabIndex={0}
                           aria-label={`Toggle dependency on ${other.topic}`}
                           aria-pressed={item.dependencies?.includes(other.id)}
                           onClick={(e) => {
                             e.stopPropagation();
                             toggleDependency(other.id);
                           }}
                           onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                e.stopPropagation();
                                toggleDependency(other.id);
                              }
                           }}
                           className="flex items-center gap-2 px-2 py-2 hover:bg-zinc-900 cursor-pointer rounded-sm focus:outline-none focus:ring-1 focus:ring-white"
                         >
                            <div className={`w-4 h-4 border border-zinc-600 flex items-center justify-center ${item.dependencies?.includes(other.id) ? 'bg-yellow-400 border-yellow-400' : ''}`}>
                              {item.dependencies?.includes(other.id) && <Check size={12} className="text-black" />}
                            </div>
                            <span className="text-sm text-white truncate">{other.topic}</span>
                         </div>
                       ))}
                    </div>
                  </>
                )}
              </div>
            )}

            {onDelete && (
              <button
                aria-label="Delete agenda item"
                onClick={(e) => {
                  e.stopPropagation();
                  if (window.confirm("Are you sure you want to delete this agenda item?")) {
                    onDelete();
                  }
                }}
                className="text-zinc-600 hover:text-red-500 transition-colors p-1"
                title="Delete Item"
              >
                <Trash2 size={18} />
              </button>
            )}
          </div>
        </div>
        
        <div 
          className={`
            bg-black rounded-sm border-2 p-5 transition-colors group cursor-pointer print:bg-white print:border-0 print:shadow-none print:p-0
            ${isCompleted ? 'border-zinc-900 hover:border-zinc-700' : 'border-zinc-800 hover:border-white'}
          `}
          onClick={() => setIsExpanded(!isExpanded)}
        >
          <div className="flex items-start gap-4">
            {/* Completion Toggle */}
            <button
              aria-label={isCompleted ? "Mark as Incomplete" : "Mark as Complete"}
              onClick={(e) => {
                e.stopPropagation();
                toggleCompletion();
              }}
              className={`mt-1 flex-shrink-0 transition-colors print:hidden ${
                isCompleted 
                  ? 'text-yellow-400 hover:text-yellow-300' 
                  : 'text-zinc-600 hover:text-white'
              }`}
              title={isCompleted ? "Mark as Incomplete" : "Mark as Complete"}
            >
              {isCompleted ? <CheckSquare size={24} /> : <Square size={24} />}
            </button>

            <div className="flex-1 min-w-0">
               <div className="flex items-start justify-between gap-4">
                {onUpdate ? (
                  <div className="flex-1 relative group/input">
                    <input 
                      aria-label="Edit topic"
                      value={item.topic}
                      onChange={(e) => onUpdate({...item, topic: e.target.value})}
                      onClick={handleInputClick}
                      className={`
                        bg-transparent text-lg font-bold focus:outline-none w-full border-b border-transparent pb-1 pr-8 transition-colors print:text-black print:placeholder-transparent
                        ${isCompleted 
                          ? 'text-zinc-500 line-through decoration-zinc-700 decoration-2 focus:no-underline focus:text-white' 
                          : 'text-white focus:text-yellow-400 group-hover:border-zinc-700 focus:!border-yellow-400 placeholder-zinc-600'
                        }
                      `}
                      placeholder="Topic"
                    />
                    {onSuggestTopic && (
                      <button
                        type="button"
                        aria-label="Auto-suggest topic"
                        onClick={handleSuggestClick}
                        disabled={isSuggestingTopic}
                        className={`absolute right-0 top-0 p-1 opacity-0 group-hover/input:opacity-100 focus:opacity-100 transition-all ${
                          isSuggestingTopic ? 'opacity-100 text-yellow-400' : 'text-zinc-600 hover:text-yellow-400'
                        }`}
                        title="AI Suggest Topic"
                      >
                         {isSuggestingTopic ? (
                           <Loader2 size={16} className="animate-spin" />
                         ) : (
                           <Sparkles size={16} />
                         )}
                      </button>
                    )}
                  </div>
                ) : (
                  <h4 className={`text-lg font-bold transition-colors leading-tight print:text-black ${
                    isCompleted ? 'text-zinc-500 line-through decoration-zinc-700 decoration-2' : 'text-white group-hover:text-yellow-400'
                  }`}>
                    {item.topic}
                  </h4>
                )}
                <button 
                  aria-label={isExpanded ? "Collapse item details" : "Expand item details"}
                  aria-expanded={isExpanded}
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsExpanded(!isExpanded);
                  }}
                  className={`transition-colors pt-1 print:hidden focus:outline-none focus:text-white ${isCompleted ? 'text-zinc-700 group-hover:text-zinc-500' : 'text-zinc-500 group-hover:text-white'}`}
                >
                  {isExpanded ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                </button>
              </div>

              {/* Dependency Badges */}
              {item.dependencies && item.dependencies.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-2">
                    {item.dependencies.map(depId => {
                      const depName = getDependencyName(depId);
                      return (
                        <div key={depId} className={`flex items-center gap-2 border px-2 py-1 rounded-sm transition-colors print:bg-white print:text-black print:border-black ${
                          isCompleted 
                            ? 'border-zinc-800 bg-zinc-900/50' 
                            : 'border-zinc-700 bg-zinc-900 hover:border-yellow-400/50'
                        }`}>
                          <Link size={12} className={isCompleted ? "text-zinc-600" : "text-yellow-400"} />
                          <div className="flex items-center gap-1">
                            <span className={`text-[10px] uppercase font-bold tracking-wider ${isCompleted ? 'text-zinc-600' : 'text-zinc-400'}`}>Requires:</span>
                            <span className={`text-xs font-bold truncate max-w-[200px] ${isCompleted ? 'text-zinc-500 line-through' : 'text-white'}`}>
                              {depName}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                </div>
              )}
              
              {isExpanded && (
                <div className={`mt-4 pt-4 border-t animate-in fade-in slide-in-from-top-1 print:border-zinc-300 ${isCompleted ? 'border-zinc-900' : 'border-zinc-800'}`}>
                  {onUpdate ? (
                    <textarea
                      aria-label="Edit description"
                      value={item.description}
                      onChange={(e) => onUpdate({...item, description: e.target.value})}
                      onClick={handleInputClick}
                      className={`
                        w-full bg-transparent text-base mb-4 leading-relaxed p-2 -ml-2 rounded-sm border-2 border-transparent focus:bg-zinc-900/50 focus:outline-none resize-y min-h-[80px] transition-all print:text-black print:bg-white print:h-auto
                        ${isCompleted 
                          ? 'text-zinc-600 focus:text-zinc-300 placeholder-zinc-800' 
                          : 'text-zinc-300 hover:border-zinc-700 focus:border-yellow-400 focus:text-white placeholder-zinc-600'
                        }
                      `}
                      placeholder="Enter agenda item description (e.g., goals, discussion points)..."
                    />
                  ) : (
                    <p className={`text-base mb-4 leading-relaxed print:text-black ${isCompleted ? 'text-zinc-600' : 'text-zinc-300'}`}>
                      {item.description}
                    </p>
                  )}
                  
                  <div className="flex items-center gap-2 text-sm">
                    <span className={`font-bold uppercase text-xs tracking-wide ${isCompleted ? 'text-zinc-700' : 'text-zinc-500'}`}>Lead:</span>
                    {onUpdate ? (
                      <input
                        aria-label="Edit speaker"
                        value={item.speaker}
                        onChange={(e) => onUpdate({...item, speaker: e.target.value})}
                        onClick={handleInputClick}
                        className={`font-mono bg-transparent border-b focus:outline-none w-48 print:text-black print:border-none ${
                          isCompleted 
                            ? 'text-zinc-600 border-zinc-900 focus:border-zinc-700' 
                            : 'text-yellow-400 border-zinc-800 focus:border-yellow-400 placeholder-zinc-700'
                        }`}
                        placeholder="Speaker"
                      />
                    ) : (
                      <span className={`font-mono font-bold print:text-black ${isCompleted ? 'text-zinc-600' : 'text-yellow-400'}`}>
                        {item.speaker}
                      </span>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export const AgendaDisplay: React.FC<AgendaDisplayProps> = ({ agenda, onAgendaUpdate, onSuggestRoles, onSuggestSingleRole, onSuggestItemTopic, isSuggestingRoles }) => {
  const [showExportMenu, setShowExportMenu] = useState(false);
  const [suggestingStakeholderIndex, setSuggestingStakeholderIndex] = useState<number | null>(null);
  const [emailErrors, setEmailErrors] = useState<Record<number, string>>({});

  const handleUpdateItem = (index: number, updatedItem: AgendaItem) => {
    if (!onAgendaUpdate) return;
    
    const updatedItems = [...agenda.items];
    updatedItems[index] = updatedItem;
    
    onAgendaUpdate({
      ...agenda,
      items: updatedItems
    });
  };

  const handleDeleteItem = (index: number) => {
    if (!onAgendaUpdate) return;
    
    const updatedItems = agenda.items.filter((_, i) => i !== index);
    onAgendaUpdate({
      ...agenda,
      items: updatedItems
    });
  };

  const handleAddItem = () => {
    if (!onAgendaUpdate) return;

    const newItem: AgendaItem = {
      id: crypto.randomUUID(),
      time: "00:00",
      duration: "15 min",
      topic: "New Topic",
      description: "Enter details for this agenda item...",
      speaker: "TBD",
      dependencies: [],
      completed: false
    };

    onAgendaUpdate({
      ...agenda,
      items: [...agenda.items, newItem]
    });
  };

  const handleUpdateStakeholder = (index: number, field: keyof Stakeholder, value: string) => {
    if (!onAgendaUpdate) return;
    const updatedStakeholders = [...agenda.stakeholders];
    updatedStakeholders[index] = { ...updatedStakeholders[index], [field]: value };
    onAgendaUpdate({ ...agenda, stakeholders: updatedStakeholders });
  };
  
  const handleEmailChange = (index: number, value: string) => {
    handleUpdateStakeholder(index, 'email', value);
    if (emailErrors[index]) {
       const error = validateEmail(value);
       if (!error) {
          setEmailErrors(prev => {
             const newErrors = { ...prev };
             delete newErrors[index];
             return newErrors;
          });
       }
    }
  };

  const handleEmailBlur = (index: number, value: string) => {
    const error = validateEmail(value);
    if (error) {
       setEmailErrors(prev => ({ ...prev, [index]: error }));
    } else {
       setEmailErrors(prev => {
         const newErrors = { ...prev };
         delete newErrors[index];
         return newErrors;
       });
    }
  };

  const handleAddStakeholder = () => {
    if (!onAgendaUpdate) return;
    onAgendaUpdate({
      ...agenda,
      stakeholders: [...agenda.stakeholders, { name: "New Stakeholder", role: "", notes: "", email: "" }]
    });
  };

  const handleDeleteStakeholder = (index: number) => {
    if (!onAgendaUpdate) return;
    onAgendaUpdate({
      ...agenda,
      stakeholders: agenda.stakeholders.filter((_, i) => i !== index)
    });
  };

  const handleSingleSuggestClick = async (index: number) => {
    if (!onSuggestSingleRole) return;
    setSuggestingStakeholderIndex(index);
    await onSuggestSingleRole(index);
    setSuggestingStakeholderIndex(null);
  };

  const handlePrint = () => {
    setShowExportMenu(false);
    window.print();
  };
  
  const handleDownloadPDF = () => {
    setShowExportMenu(false);
    const element = document.getElementById('agenda-content');
    if (!element) return;
    
    // Options for html2pdf
    const opt = {
      margin: 10,
      filename: `${agenda.title.replace(/[^a-z0-9]/gi, '_').toLowerCase()}_agenda.pdf`,
      image: { type: 'jpeg', quality: 0.98 },
      html2canvas: { scale: 2, useCORS: true, backgroundColor: '#000000' },
      jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
    };

    // @ts-ignore
    if (typeof window.html2pdf !== 'undefined') {
       // @ts-ignore
       window.html2pdf().set(opt).from(element).save();
    } else {
       alert("PDF generator is initializing. Please try again in a moment.");
    }
  };

  const handleDownloadMarkdown = () => {
    let md = `# ${agenda.title}\n\n`;
    md += `**Overview:** ${agenda.overview}\n\n`;
    
    md += `## Key Stakeholders\n`;
    agenda.stakeholders.forEach(s => {
      md += `- **${s.name}**${s.role ? ` (${s.role})` : ''}${s.email ? ` <${s.email}>` : ''}${s.notes ? `: ${s.notes}` : ''}\n`;
    });
    
    if (agenda.notes) {
      md += `\n## Meeting Notes\n${agenda.notes}\n`;
    }

    md += `\n## Agenda Timeline\n`;
    agenda.items.forEach(item => {
      const status = item.completed ? '[x]' : '[ ]';
      md += `### ${status} ${item.time} - ${item.topic} (${item.duration})\n`;
      if (item.speaker) md += `**Lead:** ${item.speaker}\n\n`;
      md += `> ${item.description}\n\n`;
      if (item.dependencies?.length) {
         const deps = item.dependencies.map(d => agenda.items.find(i => i.id === d)?.topic).filter(Boolean).join(", ");
         if (deps) md += `*Requires: ${deps}*\n\n`;
      }
    });

    const blob = new Blob([md], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${agenda.title.replace(/[^a-z0-9]/gi, '_').toLowerCase()}_agenda.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setShowExportMenu(false);
  };

  return (
    <div id="agenda-content" className="max-w-4xl mx-auto space-y-8 print:space-y-4">
      {/* Header Info */}
      <Card className="border-2 border-white bg-black print:bg-white print:border-black print:shadow-none">
        <CardHeader className="pb-6 border-b-2 border-zinc-800 print:border-black">
          <div className="flex items-center justify-between mb-3">
             <div className="flex items-center gap-2 text-yellow-400 text-sm font-bold uppercase tracking-widest print:text-black">
                <Calendar size={18} />
                <span>Generated Agenda</span>
             </div>
             {/* Export Button */}
             <div className="relative print:hidden">
                <Button 
                  variant="outline" 
                  size="sm" 
                  aria-label="Export options"
                  aria-haspopup="true"
                  aria-expanded={showExportMenu}
                  className="border-zinc-700 hover:border-white text-zinc-300 hover:text-white"
                  onClick={() => setShowExportMenu(!showExportMenu)}
                >
                  <Download size={16} className="mr-2" /> Export
                </Button>
                
                {showExportMenu && (
                  <>
                    <div className="fixed inset-0 z-40" onClick={() => setShowExportMenu(false)} />
                    <div className="absolute right-0 top-full mt-2 w-48 bg-black border-2 border-white shadow-xl z-50 flex flex-col rounded-sm" role="menu">
                      <button 
                        role="menuitem"
                        onClick={handlePrint}
                        className="flex items-center gap-3 px-4 py-3 text-sm font-bold text-white hover:bg-zinc-900 transition-colors text-left"
                      >
                        <Printer size={16} /> Print
                      </button>
                      <button 
                        role="menuitem"
                        onClick={handleDownloadPDF}
                        className="flex items-center gap-3 px-4 py-3 text-sm font-bold text-white hover:bg-zinc-900 transition-colors text-left border-t border-zinc-800"
                      >
                        <FileDown size={16} /> Download PDF
                      </button>
                      <button 
                        role="menuitem"
                        onClick={handleDownloadMarkdown}
                        className="flex items-center gap-3 px-4 py-3 text-sm font-bold text-white hover:bg-zinc-900 transition-colors text-left border-t border-zinc-800"
                      >
                        <FileText size={16} /> Download Markdown
                      </button>
                    </div>
                  </>
                )}
             </div>
          </div>
          <CardTitle className="text-4xl text-white mb-2 print:text-black">{agenda.title}</CardTitle>
          <p className="text-zinc-300 text-xl leading-relaxed font-light print:text-black">{agenda.overview}</p>
        </CardHeader>
        <CardContent className="pt-6">
          
          {/* Stakeholders Section */}
          <div className="bg-zinc-900 rounded-sm border border-zinc-800 p-5 mb-6 print:bg-white print:border-black print:p-0 print:mb-4">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Users size={24} className="text-white print:text-black" />
                <span className="text-sm font-bold text-zinc-400 uppercase tracking-wide print:text-black">Key Stakeholders</span>
              </div>
              {onSuggestRoles && (
                <Button 
                  size="sm" 
                  variant="ghost" 
                  onClick={onSuggestRoles} 
                  disabled={isSuggestingRoles}
                  aria-label={isSuggestingRoles ? "Suggesting roles..." : "Auto-fill stakeholder roles and notes"}
                  className="text-yellow-400 hover:text-black hover:bg-yellow-400 border border-zinc-700 hover:border-yellow-400 print:hidden"
                >
                  {isSuggestingRoles ? (
                    <span className="animate-spin mr-2">⟳</span>
                  ) : (
                    <Sparkles size={16} className="mr-2" />
                  )}
                  {isSuggestingRoles ? 'Suggesting...' : 'Auto-Fill Roles & Notes'}
                </Button>
              )}
            </div>

            <div className="space-y-3">
              {agenda.stakeholders.map((person, idx) => (
                <div key={idx} className="group relative p-4 rounded-sm border border-zinc-800 hover:border-zinc-600 hover:bg-black transition-all print:border-b print:border-x-0 print:border-t-0 print:border-zinc-300 print:bg-white print:rounded-none print:px-0">
                  {onAgendaUpdate && (
                    <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity print:hidden">
                      <button 
                        aria-label={`Delete stakeholder ${person.name || 'unnamed'}`}
                        onClick={() => handleDeleteStakeholder(idx)}
                        className="text-zinc-600 hover:text-red-500 p-1"
                      >
                         <Trash2 size={14} />
                      </button>
                    </div>
                  )}
                  
                  <div className="flex flex-col gap-2">
                    {/* Top Row: Name, Role, Email */}
                    <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center">
                      <div className="w-full sm:w-[30%] flex items-center gap-2">
                          {onAgendaUpdate ? (
                            <>
                              <div className="relative flex-1">
                                <input 
                                  aria-label={`Stakeholder name ${idx + 1}`}
                                  value={person.name}
                                  onChange={(e) => handleUpdateStakeholder(idx, 'name', e.target.value)}
                                  className="bg-transparent font-bold text-white w-full focus:outline-none border-b border-transparent focus:border-yellow-400 pb-1 print:text-black"
                                  placeholder="Stakeholder Name"
                                />
                              </div>
                              {onSuggestSingleRole && (
                                <button
                                  type="button"
                                  aria-label={`Auto-fill details for stakeholder ${person.name || idx + 1}`}
                                  onClick={() => handleSingleSuggestClick(idx)}
                                  disabled={suggestingStakeholderIndex === idx || !person.name?.trim()}
                                  className={`
                                    p-1.5 rounded-sm transition-colors flex-shrink-0 print:hidden border border-transparent hover:border-zinc-700 hover:bg-zinc-900
                                    ${suggestingStakeholderIndex === idx 
                                      ? 'text-yellow-400 border-zinc-800 bg-zinc-900' 
                                      : 'text-zinc-600 hover:text-yellow-400'}
                                    ${!person.name?.trim() ? 'opacity-30 cursor-not-allowed' : ''}
                                  `}
                                  title="Auto-fill Role & Notes for this person"
                                >
                                  {suggestingStakeholderIndex === idx ? (
                                    <Loader2 size={16} className="animate-spin" />
                                  ) : (
                                    <Sparkles size={16} />
                                  )}
                                </button>
                              )}
                            </>
                          ) : (
                            <span className="font-bold text-white block print:text-black">{person.name}</span>
                          )}
                      </div>

                      <div className="w-full sm:w-[35%]">
                        {onAgendaUpdate ? (
                          <input 
                            aria-label={`Stakeholder role ${idx + 1}`}
                            value={person.role}
                            onChange={(e) => handleUpdateStakeholder(idx, 'role', e.target.value)}
                            className="bg-transparent text-sm text-yellow-400 w-full focus:outline-none border-b border-transparent focus:border-yellow-400 pb-1 placeholder-zinc-700 font-mono print:text-black"
                            placeholder="Job Title / Role"
                          />
                        ) : (
                          <span className="text-sm text-yellow-400 font-mono block print:text-black">{person.role}</span>
                        )}
                      </div>

                      <div className="w-full sm:w-[35%] relative">
                         {onAgendaUpdate ? (
                           <>
                              <input 
                                aria-label={`Stakeholder email ${idx + 1}`}
                                value={person.email || ""}
                                onChange={(e) => handleEmailChange(idx, e.target.value)}
                                onBlur={(e) => handleEmailBlur(idx, e.target.value)}
                                className={`bg-transparent text-sm w-full focus:outline-none border-b pb-1 placeholder-zinc-700 font-mono print:text-black transition-colors ${
                                  emailErrors[idx] 
                                    ? 'text-red-400 border-red-500 focus:border-red-500' 
                                    : 'text-zinc-400 border-transparent focus:border-yellow-400'
                                }`}
                                placeholder="Email Address"
                              />
                              {emailErrors[idx] && (
                                <p className="absolute top-full left-0 text-[10px] text-red-500 mt-0.5 font-bold tracking-wide">{emailErrors[idx]}</p>
                              )}
                           </>
                         ) : (
                           person.email && <span className="text-sm text-zinc-400 font-mono block print:text-black">{person.email}</span>
                         )}
                      </div>
                    </div>

                    {/* Bottom Row: Context Notes */}
                    <div className="w-full mt-3">
                      {onAgendaUpdate ? (
                         <textarea 
                           aria-label={`Stakeholder notes ${idx + 1}`}
                           value={person.notes || ""}
                           onChange={(e) => handleUpdateStakeholder(idx, 'notes', e.target.value)}
                           className="bg-zinc-950/50 text-xs text-zinc-300 w-full focus:outline-none border-l-2 border-zinc-700 focus:border-white pl-2 py-1 placeholder-zinc-700 resize-none h-auto min-h-[2.5em] print:bg-white print:text-black print:border-zinc-300"
                           placeholder="Add notes on responsibility or context..."
                           rows={1}
                         />
                      ) : (
                        person.notes && <p className="text-xs text-zinc-400 border-l-2 border-zinc-800 pl-2 print:text-zinc-600 print:border-zinc-300">{person.notes}</p>
                      )}
                    </div>
                  </div>
                </div>
              ))}
              
              {onAgendaUpdate && (
                <Button 
                  variant="ghost" 
                  size="sm" 
                  aria-label="Add new stakeholder"
                  onClick={handleAddStakeholder}
                  className="mt-2 text-zinc-500 hover:text-white print:hidden"
                >
                  <Plus size={16} className="mr-2" /> Add Stakeholder
                </Button>
              )}
            </div>
          </div>

          {/* Meeting Notes Section */}
          <div className="bg-zinc-900 rounded-sm border border-zinc-800 p-5 print:bg-white print:border-black print:p-0">
             <div className="flex items-center gap-2 mb-4">
                <NotebookPen size={24} className="text-white print:text-black" />
                <span className="text-sm font-bold text-zinc-400 uppercase tracking-wide print:text-black">General Notes</span>
             </div>
             {onAgendaUpdate ? (
               <textarea
                 aria-label="General meeting notes"
                 value={agenda.notes || ""}
                 onChange={(e) => onAgendaUpdate({...agenda, notes: e.target.value})}
                 className="w-full bg-black text-sm text-zinc-300 p-4 rounded-sm border border-zinc-800 focus:border-white focus:outline-none resize-y min-h-[120px] placeholder-zinc-700 font-mono leading-relaxed print:bg-white print:text-black print:border-zinc-300"
                 placeholder="Capture general meeting notes, decisions, or open questions here..."
               />
             ) : (
               <div className="p-4 bg-black rounded-sm border border-zinc-800 min-h-[100px] whitespace-pre-wrap text-sm text-zinc-300 font-mono leading-relaxed print:bg-white print:text-black print:border-zinc-300">
                 {agenda.notes || "No notes added."}
               </div>
             )}
          </div>

        </CardContent>
      </Card>

      {/* Timeline */}
      <div className="relative pl-2">
        {agenda.items.map((item, index) => (
          <TimelineItem 
            key={item.id} 
            item={item} 
            // Show connector if it's not the last item OR if we are in edit mode (so it connects to the Add button)
            hasConnector={index !== agenda.items.length - 1 || !!onAgendaUpdate}
            onUpdate={onAgendaUpdate ? (item) => handleUpdateItem(index, item) : undefined}
            onDelete={onAgendaUpdate ? () => handleDeleteItem(index) : undefined}
            onSuggestTopic={onSuggestItemTopic ? () => onSuggestItemTopic(index) : undefined}
            allItems={agenda.items}
          />
        ))}

        {/* Add Button Area */}
        {onAgendaUpdate && (
          <div className="relative flex gap-6 pb-8 print:hidden">
             {/* Connection Line from previous item logic handles the line to here */}
             <div className="absolute left-[19px] -top-8 bottom-0 w-0.5 bg-zinc-700 -z-10" />
             
             {/* Plus Icon Circle */}
             <div className="relative flex-shrink-0 z-10">
                 <button 
                  aria-label="Add new agenda item"
                  onClick={handleAddItem}
                  className="w-10 h-10 rounded-full bg-zinc-900 border-2 border-zinc-600 flex items-center justify-center hover:bg-white hover:text-black hover:border-white transition-all text-zinc-400"
                >
                  <Plus size={20} />
                 </button>
             </div>

             <div className="flex-1 pt-1">
                 <Button 
                   variant="ghost" 
                   aria-label="Add new agenda item"
                   className="w-full border-2 border-dashed border-zinc-800 text-zinc-500 hover:text-white hover:border-zinc-500 hover:bg-zinc-900/50 justify-start h-auto py-3 px-5"
                   onClick={handleAddItem}
                 >
                   Add Agenda Item
                 </Button>
             </div>
          </div>
        )}
        
        {/* End Node */}
        <div className="relative flex gap-6 pt-4 print:pt-0">
           {/* If editing, connect from Add Button */}
           {onAgendaUpdate && (
             <div className="absolute left-[19px] -top-8 bottom-2 w-0.5 bg-zinc-700 print:hidden" />
           )}
           
           <div className="relative flex-shrink-0 z-10">
            <div className="w-10 h-10 rounded-full bg-black border-2 border-zinc-600 flex items-center justify-center print:bg-white print:border-black">
              <div className="w-3 h-3 rounded-full bg-zinc-600 print:bg-black" />
            </div>
          </div>
          <div className="pt-2">
            <p className="text-sm font-bold text-zinc-500 uppercase tracking-widest print:text-black">End of Meeting</p>
          </div>
        </div>
      </div>
    </div>
  );
};
