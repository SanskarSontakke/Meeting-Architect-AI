
import React, { useState } from 'react';
import { FileUploader } from './components/FileUploader';
import { AgendaDisplay } from './components/AgendaDisplay';
import { ChatBot } from './components/ChatBot';
import { Button } from './components/ui/Button';
import { generateMeetingAgenda, suggestStakeholderRoles, suggestAgendaItemTopic } from './services/geminiService';
import { MeetingAgenda } from './types';
import { Layout, Sparkles, AlertCircle, ChevronRight, FileText } from 'lucide-react';

const App: React.FC = () => {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileContent, setFileContent] = useState<string>("");
  const [agenda, setAgenda] = useState<MeetingAgenda | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isSuggestingRoles, setIsSuggestingRoles] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFileSelect = (file: File) => {
    setError(null);
    setSelectedFile(file);
    
    // Read file content
    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result as string;
      setFileContent(text);
    };
    reader.onerror = () => {
      setError("Failed to read file.");
    };
    reader.readAsText(file);
  };

  const handleGenerate = async () => {
    if (!fileContent) return;
    
    setIsGenerating(true);
    setError(null);
    
    try {
      const result = await generateMeetingAgenda(fileContent);
      setAgenda(result);
    } catch (err) {
      console.error(err);
      setError("Failed to generate agenda. Please ensure your API Key is valid and the document text is clear.");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSuggestRoles = async () => {
    if (!agenda || !fileContent) return;
    
    setIsSuggestingRoles(true);
    try {
      const updatedStakeholders = await suggestStakeholderRoles(agenda.stakeholders, fileContent);
      setAgenda({
        ...agenda,
        stakeholders: updatedStakeholders
      });
    } catch (err) {
      console.error("Failed to suggest roles", err);
    } finally {
      setIsSuggestingRoles(false);
    }
  };

  const handleSuggestSingleRole = async (index: number) => {
    if (!agenda || !fileContent) return;
    
    const targetStakeholder = agenda.stakeholders[index];
    if (!targetStakeholder.name.trim()) return;

    try {
      // Reuse existing service but pass single item array
      const suggestions = await suggestStakeholderRoles([targetStakeholder], fileContent);
      if (suggestions && suggestions.length > 0) {
        const updatedStakeholders = [...agenda.stakeholders];
        updatedStakeholders[index] = suggestions[0];
        setAgenda({ ...agenda, stakeholders: updatedStakeholders });
      }
    } catch (err) {
      console.error("Failed to suggest single role", err);
      setError("Could not suggest role. Please try again.");
    }
  };

  const handleSuggestItemTopic = async (index: number) => {
    if (!agenda || !fileContent) return;

    const item = agenda.items[index];
    try {
      const newTopic = await suggestAgendaItemTopic(item.topic, item.description, fileContent);
      if (newTopic) {
        const updatedItems = [...agenda.items];
        updatedItems[index] = { ...item, topic: newTopic };
        setAgenda({ ...agenda, items: updatedItems });
      }
    } catch (err) {
      console.error("Failed to suggest topic", err);
      setError("Could not suggest topic. Please try again.");
    }
  };

  const handleClear = () => {
    setSelectedFile(null);
    setFileContent("");
    setAgenda(null);
    setError(null);
  };

  return (
    <div className="flex h-screen bg-black text-white selection:bg-yellow-400 selection:text-black print:block print:bg-white print:h-auto">
      {/* Left Sidebar */}
      <div className="w-80 bg-black border-r-2 border-zinc-800 flex flex-col z-10 print:hidden">
        <div className="p-8 border-b-2 border-zinc-800">
          <div className="flex items-center gap-3 font-black text-white text-xl uppercase tracking-tighter">
            <div className="w-10 h-10 bg-yellow-400 rounded-sm flex items-center justify-center text-black border-2 border-transparent">
              <Layout size={20} strokeWidth={2.5} />
            </div>
            Meeting<br/>Architect
          </div>
        </div>

        <div className="p-6 flex-1 overflow-y-auto space-y-8">
          <div className="space-y-3">
            <label className="text-sm font-bold text-white uppercase tracking-wide">Source Document</label>
            <FileUploader 
              onFileSelect={handleFileSelect} 
              selectedFile={selectedFile}
              onClear={handleClear}
            />
          </div>

          {selectedFile && !agenda && (
            <div className="bg-zinc-900 border-2 border-zinc-700 rounded-sm p-5">
              <h4 className="text-sm font-bold text-white mb-3 flex items-center gap-2 uppercase tracking-wide">
                <Sparkles size={16} className="text-yellow-400" />
                Ready to Process
              </h4>
              <p className="text-sm text-zinc-300 mb-5 leading-relaxed font-light">
                Gemini will analyze <strong>{selectedFile.name}</strong> to extract key stakeholders, time allocations, and discussion topics.
              </p>
              <Button 
                onClick={handleGenerate} 
                disabled={isGenerating} 
                className="w-full"
                variant="primary"
              >
                {isGenerating ? (
                  <span className="flex items-center gap-2">
                    <span className="w-4 h-4 border-2 border-black/30 border-t-black rounded-full animate-spin" />
                    Generating...
                  </span>
                ) : (
                  <span className="flex items-center gap-2">
                    Generate Agenda <ChevronRight size={16} />
                  </span>
                )}
              </Button>
            </div>
          )}
          
          {error && (
            <div className="bg-red-950/20 border-2 border-red-800 rounded-sm p-4 flex items-start gap-3">
              <AlertCircle size={20} className="text-red-500 mt-0.5 flex-shrink-0" />
              <p className="text-sm text-red-400 leading-relaxed font-bold">{error}</p>
            </div>
          )}

          {/* Instructions / Help */}
          {!selectedFile && (
            <div className="border-2 border-dashed border-zinc-800 rounded-sm p-5 bg-zinc-900/30">
              <h4 className="text-xs font-bold text-zinc-400 uppercase tracking-widest mb-4">How it works</h4>
              <ul className="space-y-4">
                {[
                  "Upload meeting notes, project specs, or transcripts.",
                  "AI identifies stakeholders and key topics.",
                  "Review the generated timeline agenda.",
                  "Chat with the assistant to refine details."
                ].map((step, i) => (
                  <li key={i} className="flex gap-4 text-sm text-zinc-300">
                    <span className="flex-shrink-0 w-6 h-6 rounded-sm bg-black text-white border border-zinc-600 flex items-center justify-center text-xs font-bold font-mono">
                      {i + 1}
                    </span>
                    {step}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <div className="p-4 border-t-2 border-zinc-800 bg-black text-center">
          <p className="text-xs text-zinc-500 font-mono">Powered by Google Gemini 3.0 Pro</p>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 overflow-y-auto bg-black relative print:bg-white print:overflow-visible print:w-full print:absolute print:inset-0">
        <main className="min-h-full p-8 lg:p-16 pb-32 print:p-8 print:pb-0">
          {!agenda ? (
            <div className="h-full flex flex-col items-center justify-center text-center max-w-lg mx-auto mt-20 opacity-30 select-none">
              <div className="w-32 h-32 bg-zinc-900 rounded-sm flex items-center justify-center mb-8 border-2 border-zinc-800">
                <FileText size={64} className="text-zinc-700" strokeWidth={1.5} />
              </div>
              <h2 className="text-3xl font-black text-white mb-3 uppercase tracking-tight">No Agenda Yet</h2>
              <p className="text-zinc-400 text-lg">
                Upload a document in the sidebar to generate your meeting timeline.
              </p>
            </div>
          ) : (
            <AgendaDisplay 
              agenda={agenda} 
              onAgendaUpdate={setAgenda} 
              onSuggestRoles={handleSuggestRoles}
              onSuggestSingleRole={handleSuggestSingleRole}
              onSuggestItemTopic={handleSuggestItemTopic}
              isSuggestingRoles={isSuggestingRoles}
            />
          )}
        </main>

        {/* Chat Widget */}
        <ChatBot documentContext={fileContent || "No document loaded."} />
      </div>
    </div>
  );
};

export default App;
