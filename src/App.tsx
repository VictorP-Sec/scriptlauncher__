import React, { useState, useEffect } from 'react';
import { 
  Download, 
  Github, 
  RefreshCw, 
  FileCode,
  Search,
  ExternalLink,
  AlertCircle,
  Loader2
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface GitHubFile {
  name: string;
  path: string;
  download_url: string;
  type: string;
}

export default function App() {
  const [repoUrl, setRepoUrl] = useState(() => {
    return localStorage.getItem('vault_repo_url') || 'https://github.com/VictorP-Sec/scriptlauncher__/tree/main/scripts';
  });
  const [scripts, setScripts] = useState<GitHubFile[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const fetchScripts = async () => {
    if (!repoUrl) return;
    
    setLoading(true);
    setError(null);
    localStorage.setItem('vault_repo_url', repoUrl);
    
    try {
      // Parse owner and repo from URL
      const match = repoUrl.match(/github\.com\/([^/]+)\/([^/]+)/);
      if (!match) {
        throw new Error('URL de GitHub no válida. Usa el formato: https://github.com/usuario/repositorio');
      }
      
      const [, owner, repo] = match;
      const cleanRepo = repo.replace(/\.git$/, '');
      
      // Fetch contents of 'scripts' folder
      const response = await fetch(`https://api.github.com/repos/${owner}/${cleanRepo}/contents/scripts`);
      
      if (!response.ok) {
        if (response.status === 404) {
          throw new Error('No se encontró la carpeta "scripts" en este repositorio.');
        }
        throw new Error('Error al conectar con GitHub. Verifica el repositorio.');
      }
      
      const data = await response.json();
      const fileList = Array.isArray(data) ? data : [];
      
      // Filter only files (not directories)
      setScripts(fileList.filter((item: any) => item.type === 'file'));
    } catch (err: any) {
      setError(err.message);
      setScripts([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchScripts();
  }, []);

  const formatFilename = (filename: string) => {
    // Remove extension
    const name = filename.replace(/\.[^/.]+$/, "");
    // Split by capital letters or underscores/hyphens
    return name
      .replace(/([A-Z])/g, ' $1') // Add space before capitals
      .replace(/[_-]/g, ' ')      // Replace underscores/hyphens with spaces
      .trim()
      .replace(/^\w/, (c) => c.toUpperCase()); // Capitalize first letter
  };

  const handleDownload = async (url: string, filename: string) => {
    try {
      const response = await fetch(url);
      const blob = await response.blob();
      const blobUrl = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(blobUrl);
    } catch (err) {
      console.error('Error downloading file:', err);
      alert('No se pudo descargar el archivo directamente. Intenta abrirlo y guardarlo manualmente.');
    }
  };

  const filteredScripts = scripts.filter(script => 
    script.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    formatFilename(script.name).toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-[#0A0A0A] text-white font-sans selection:bg-primary/30">
      {/* Header */}
      <header className="border-b border-white/5 bg-black/50 backdrop-blur-xl sticky top-0 z-50">
        <div className="max-w-5xl mx-auto px-6 h-20 flex items-center justify-between gap-8">
          <div className="flex items-center gap-3 shrink-0">
            <div className="w-10 h-10 bg-white/5 rounded-xl flex items-center justify-center border border-white/10">
              <Github size={22} className="text-white" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight">Script Vault</h1>
              <p className="text-[10px] font-mono opacity-40 uppercase tracking-widest">Auto-Sync GitHub</p>
            </div>
          </div>

          <div className="flex-grow max-w-xl relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-white/20" size={18} />
            <input 
              type="text" 
              placeholder="Buscar en mis scripts..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-white/5 border border-white/10 rounded-2xl pl-12 pr-4 py-3 text-sm focus:outline-none focus:border-white/20 transition-all"
            />
          </div>

          <button 
            onClick={fetchScripts}
            disabled={loading}
            className="p-3 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 transition-all disabled:opacity-50"
          >
            <RefreshCw size={20} className={loading ? 'animate-spin' : ''} />
          </button>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-12">
        {/* Repo Configuration */}
        <section className="mb-16">
          <div className="bg-white/5 border border-white/10 rounded-3xl p-8">
            <h2 className="text-sm font-mono uppercase tracking-widest opacity-40 mb-4">Configuración del Repositorio</h2>
            <div className="flex gap-4">
              <input 
                type="text" 
                value={repoUrl}
                onChange={(e) => setRepoUrl(e.target.value)}
                placeholder="https://github.com/usuario/repositorio"
                className="flex-grow bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-sm font-mono focus:outline-none focus:border-white/30 transition-all"
              />
              <button 
                onClick={fetchScripts}
                className="bg-white text-black px-6 py-3 rounded-xl font-bold text-sm hover:bg-white/90 transition-all active:scale-95"
              >
                Conectar
              </button>
            </div>
            <p className="mt-4 text-xs opacity-40 flex items-center gap-2">
              <ExternalLink size={12} /> Se buscarán archivos dentro de la carpeta <code className="bg-white/10 px-1 rounded">/scripts</code>
            </p>
          </div>
        </section>

        {/* Error State */}
        {error && (
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-12 p-6 bg-red-500/10 border border-red-500/20 rounded-2xl flex items-center gap-4 text-red-400"
          >
            <AlertCircle size={24} />
            <p className="text-sm font-medium">{error}</p>
          </motion.div>
        )}

        {/* Scripts List */}
        <div className="space-y-4">
          <div className="flex items-center justify-between mb-8">
            <h3 className="text-2xl font-bold tracking-tight">Mis Scripts ({filteredScripts.length})</h3>
          </div>

          {loading ? (
            <div className="py-20 flex flex-col items-center justify-center gap-4 opacity-40">
              <Loader2 size={32} className="animate-spin" />
              <p className="text-sm font-mono uppercase tracking-widest">Sincronizando con GitHub...</p>
            </div>
          ) : filteredScripts.length > 0 ? (
            <div className="grid gap-3">
              <AnimatePresence mode="popLayout">
                {filteredScripts.map((script) => (
                  <motion.div 
                    key={script.name}
                    layout
                    initial={{ opacity: 0, scale: 0.98 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.98 }}
                    className="group bg-white/5 border border-white/10 rounded-2xl p-6 flex items-center justify-between hover:bg-white/[0.08] hover:border-white/20 transition-all"
                  >
                    <div className="flex items-center gap-5">
                      <div className="w-12 h-12 bg-black/40 rounded-xl flex items-center justify-center text-white/40 group-hover:text-white transition-colors border border-white/5">
                        <FileCode size={24} />
                      </div>
                      <div>
                        <h4 className="text-lg font-bold tracking-tight mb-1">
                          {formatFilename(script.name)}
                        </h4>
                        <p className="text-xs font-mono opacity-30 group-hover:opacity-60 transition-opacity">
                          {script.name}
                        </p>
                      </div>
                    </div>

                    <button 
                      onClick={() => handleDownload(script.download_url, script.name)}
                      className="bg-white/10 hover:bg-white text-white hover:text-black px-6 py-3 rounded-xl font-bold text-sm flex items-center gap-2 transition-all active:scale-95"
                    >
                      <Download size={18} />
                      Descargar
                    </button>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          ) : (
            <div className="py-32 border-2 border-dashed border-white/5 rounded-3xl flex flex-col items-center justify-center text-center px-6">
              <div className="w-16 h-16 bg-white/5 rounded-full flex items-center justify-center mb-6">
                <FileCode size={32} className="opacity-20" />
              </div>
              <h4 className="text-xl font-bold mb-2">No se encontraron scripts</h4>
              <p className="text-sm opacity-40 max-w-xs">
                Asegúrate de tener archivos en la carpeta <code className="bg-white/10 px-1 rounded">/scripts</code> de tu repositorio.
              </p>
            </div>
          )}
        </div>
      </main>

      {/* Footer */}
      <footer className="max-w-5xl mx-auto px-6 py-12 border-t border-white/5 flex justify-between items-center opacity-30">
        <p className="text-[10px] font-mono uppercase tracking-widest">Script Vault v3.0</p>
        <div className="flex gap-6 text-[10px] font-mono uppercase tracking-widest">
          <a href="#" className="hover:text-white transition-colors">GitHub API</a>
          <a href="#" className="hover:text-white transition-colors">Docs</a>
        </div>
      </footer>
    </div>
  );
}
