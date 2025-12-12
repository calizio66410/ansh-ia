import React, { useState, useEffect } from 'react';

const AGIProtocolGenerator = () => {
  // États principaux
  const [formData, setFormData] = useState({
    domain: 'nlp',
    task: '',
    modelType: '',
    datasetSize: 10000,
    numClasses: 10,
    primaryMetric: 'accuracy',
    targetValue: 0.9,
    maxTime: 24,
    gpuMemory: 16,
    framework: 'pytorch',
    additionalContext: ''
  });

  const [protocol, setProtocol] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('visual');
  const [expandedSteps, setExpandedSteps] = useState({});
  const [feedback, setFeedback] = useState({ clarity: 0, completeness: 50, success: null, comments: '' });
  const [feedbackSubmitted, setFeedbackSubmitted] = useState(false);
  const [stats, setStats] = useState({ total: 0, avgClarity: 0, successRate: 0 });
  const [history, setHistory] = useState([]);
  const [toast, setToast] = useState(null);

  // Charger stats depuis localStorage
  useEffect(() => {
    const saved = localStorage.getItem('agi-protocol-stats');
    if (saved) {
      setStats(JSON.parse(saved));
    }
    const savedHistory = localStorage.getItem('agi-protocol-history');
    if (savedHistory) {
      setHistory(JSON.parse(savedHistory));
    }
  }, []);

  // Afficher un toast
  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  // Générer le protocole via Claude API
  const generateProtocol = async () => {
    if (!formData.task || !formData.modelType) {
      showToast('Veuillez remplir tous les champs obligatoires', 'error');
      return;
    }

    setLoading(true);
    setError(null);
    setProtocol(null);
    setFeedbackSubmitted(false);

    const prompt = `Tu es un expert en Machine Learning et Fine-Tuning de modèles. Génère un protocole de fine-tuning complet et détaillé au format JSON STRICT.

PROBLÈME À RÉSOUDRE:
- Domaine: ${formData.domain}
- Tâche: ${formData.task}
- Modèle de base: ${formData.modelType}
- Dataset: ${formData.datasetSize} échantillons, ${formData.numClasses} classes
- Métrique cible: ${formData.primaryMetric} ≥ ${formData.targetValue}
- Contraintes: Max ${formData.maxTime}h, GPU ${formData.gpuMemory}GB
- Framework: ${formData.framework}
${formData.additionalContext ? `- Contexte additionnel: ${formData.additionalContext}` : ''}

GÉNÈRE UN JSON AVEC CETTE STRUCTURE EXACTE (pas de markdown, juste le JSON):
{
  "protocol_version": "1.0",
  "problem_summary": "résumé court du problème",
  "steps": [
    {
      "step_name": "data_preprocessing",
      "description": "description de l'étape",
      "actions": [
        {"action": "nom_action", "parameters": {"param1": "value1"}, "rationale": "pourquoi"}
      ],
      "estimated_time": "Xh",
      "tools": ["outil1", "outil2"]
    },
    {
      "step_name": "model_setup",
      "description": "description",
      "actions": [...],
      "hyperparameters": {
        "learning_rate": 0.0001,
        "batch_size": 32,
        "epochs": 10,
        "optimizer": "AdamW",
        "scheduler": "cosine",
        "weight_decay": 0.01
      }
    },
    {
      "step_name": "training_configuration",
      "description": "description",
      "actions": [...],
      "hyperparameters": {...}
    },
    {
      "step_name": "evaluation",
      "description": "description",
      "actions": [...],
      "metrics": ["accuracy", "f1", "precision", "recall"]
    }
  ],
  "metadata": {
    "estimated_total_time": "Xh",
    "memory_requirements": "X GB",
    "recommended_hardware": "description",
    "potential_issues": ["issue1", "issue2"],
    "optimization_tips": ["tip1", "tip2"]
  },
  "rationale": "explication générale de l'approche choisie"
}

IMPORTANT: Réponds UNIQUEMENT avec le JSON valide, sans aucun texte avant ou après.`;

    try {
      const response = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": process.env.ANTHROPIC_API_KEY,
          "anthropic-version": "2023-06-01"
        },
        body: JSON.stringify({
          model: "claude-3-5-sonnet-20240620",
          max_tokens: 4000,
          messages: [{ role: "user", content: prompt }]
        })
      });

      const data = await response.json();

      if (data.error) {
        throw new Error(data.error.message || 'Erreur API Claude');
      }

      const content = data.content?.[0]?.text || '';

      // Extraire le JSON
      let jsonStr = content;
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        jsonStr = jsonMatch[0];
      }

      const parsed = JSON.parse(jsonStr);
      parsed.protocol_id = `PROTO-${Date.now().toString(36).toUpperCase()}`;
      parsed.generated_at = new Date().toISOString();

      setProtocol(parsed);

      // Mettre à jour les stats
      const newStats = {
        ...stats,
        total: stats.total + 1
      };
      setStats(newStats);
      localStorage.setItem('agi-protocol-stats', JSON.stringify(newStats));

      // Ajouter à l'historique
      const newHistory = [{
        id: parsed.protocol_id,
        domain: formData.domain,
        task: formData.task,
        model: formData.modelType,
        date: parsed.generated_at
      }, ...history].slice(0, 10);
      setHistory(newHistory);
      localStorage.setItem('agi-protocol-history', JSON.stringify(newHistory));

      showToast('Protocole généré avec succès!', 'success');

    } catch (err) {
      console.error('Generation error:', err);
      setError(err.message || 'Erreur lors de la génération');
      showToast('Erreur: ' + (err.message || 'Génération échouée'), 'error');
    } finally {
      setLoading(false);
    }
  };

  // Soumettre le feedback
  const submitFeedback = () => {
    if (feedback.clarity === 0) {
      showToast('Veuillez noter la clarté', 'error');
      return;
    }

    const newStats = {
      total: stats.total,
      avgClarity: stats.total > 1
        ? ((stats.avgClarity * (stats.total - 1)) + feedback.clarity) / stats.total
        : feedback.clarity,
      successRate: feedback.success !== null
        ? stats.total > 1
          ? ((stats.successRate * (stats.total - 1)) + (feedback.success ? 100 : 0)) / stats.total
          : (feedback.success ? 100 : 0)
        : stats.successRate
    };

    setStats(newStats);
    localStorage.setItem('agi-protocol-stats', JSON.stringify(newStats));
    setFeedbackSubmitted(true);
    showToast('Feedback soumis! Merci de contribuer à l\'amélioration du système.', 'success');
  };

  // Toggle step expansion
  const toggleStep = (index) => {
    setExpandedSteps(prev => ({ ...prev, [index]: !prev[index] }));
  };

  // Convertir JSON en YAML simplifié
  const jsonToYaml = (obj, indent = 0) => {
    const spaces = '  '.repeat(indent);
    let yaml = '';
    for (const [key, value] of Object.entries(obj)) {
      if (value === null || value === undefined) continue;
      if (Array.isArray(value)) {
        yaml += `${spaces}${key}:\n`;
        value.forEach(item => {
          if (typeof item === 'object') {
            yaml += `${spaces}- \n`;
            yaml += jsonToYaml(item, indent + 2);
          } else {
            yaml += `${spaces}- ${item}\n`;
          }
        });
      } else if (typeof value === 'object') {
        yaml += `${spaces}${key}:\n${jsonToYaml(value, indent + 1)}`;
      } else {
        yaml += `${spaces}${key}: ${value}\n`;
      }
    }
    return yaml;
  };

  // Copier le protocole
  const copyProtocol = () => {
    navigator.clipboard.writeText(JSON.stringify(protocol, null, 2));
    showToast('Protocole copié!', 'success');
  };

  // Styles
  // SECURITY WARNING: This component makes a direct API call to the Anthropic service
  // from the client-side, which exposes the API key. In a production environment,
  // this is a critical security vulnerability. The API call should be moved to a
  // secure backend proxy to protect the API key.

  // MAINTAINABILITY NOTE: This component is large and contains inline styles.
  // For better maintainability, it could be broken down into smaller components,
  // and styles could be extracted into separate CSS files or a CSS-in-JS solution.
  const styles = {
    container: {
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #0a0a0f 0%, #12121a 50%, #0a0a0f 100%)',
      color: '#e0e0e8',
      fontFamily: "'Rajdhani', 'Segoe UI', sans-serif",
      position: 'relative',
      overflow: 'hidden'
    },
    grid: {
      position: 'fixed',
      inset: 0,
      backgroundImage: `
        linear-gradient(rgba(0, 245, 255, 0.03) 1px, transparent 1px),
        linear-gradient(90deg, rgba(0, 245, 255, 0.03) 1px, transparent 1px)
      `,
      backgroundSize: '50px 50px',
      pointerEvents: 'none',
      zIndex: 0
    },
    header: {
      background: 'rgba(18, 18, 26, 0.95)',
      borderBottom: '1px solid rgba(0, 245, 255, 0.3)',
      padding: '1rem 2rem',
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      position: 'relative',
      zIndex: 10,
      backdropFilter: 'blur(10px)'
    },
    logo: {
      display: 'flex',
      alignItems: 'center',
      gap: '1rem'
    },
    logoIcon: {
      width: '50px',
      height: '50px',
      background: 'linear-gradient(135deg, #00f5ff, #ff00ff)',
      borderRadius: '12px',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      fontSize: '1.5rem',
      boxShadow: '0 0 20px rgba(0, 245, 255, 0.5)',
      animation: 'pulse 2s ease-in-out infinite'
    },
    title: {
      fontFamily: "'Orbitron', monospace",
      fontSize: '1.4rem',
      background: 'linear-gradient(135deg, #00f5ff, #ff00ff)',
      WebkitBackgroundClip: 'text',
      WebkitTextFillColor: 'transparent',
      letterSpacing: '2px',
      margin: 0
    },
    statsContainer: {
      display: 'flex',
      gap: '2rem'
    },
    stat: {
      textAlign: 'center'
    },
    statValue: {
      fontFamily: "'Orbitron', monospace",
      fontSize: '1.5rem',
      fontWeight: 700,
      color: '#00f5ff',
      textShadow: '0 0 10px rgba(0, 245, 255, 0.5)'
    },
    statLabel: {
      fontSize: '0.7rem',
      color: '#8888a0',
      textTransform: 'uppercase',
      letterSpacing: '1px'
    },
    main: {
      display: 'grid',
      gridTemplateColumns: '1fr 1fr',
      gap: '1.5rem',
      padding: '1.5rem',
      maxWidth: '1600px',
      margin: '0 auto',
      position: 'relative',
      zIndex: 5
    },
    panel: {
      background: 'rgba(15, 15, 24, 0.9)',
      border: '1px solid rgba(0, 245, 255, 0.2)',
      borderRadius: '16px',
      overflow: 'hidden',
      position: 'relative',
      backdropFilter: 'blur(10px)'
    },
    panelGlow: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      height: '3px',
      background: 'linear-gradient(90deg, #00f5ff, #ff00ff)'
    },
    panelHeader: {
      padding: '1.25rem 1.5rem',
      borderBottom: '1px solid rgba(255, 255, 255, 0.05)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between'
    },
    panelTitle: {
      fontFamily: "'Orbitron', monospace",
      fontSize: '1rem',
      color: '#00f5ff',
      display: 'flex',
      alignItems: 'center',
      gap: '0.5rem',
      letterSpacing: '1px',
      margin: 0
    },
    panelBody: {
      padding: '1.5rem',
      maxHeight: 'calc(100vh - 300px)',
      overflowY: 'auto'
    },
    formGroup: {
      marginBottom: '1.25rem'
    },
    label: {
      display: 'block',
      fontSize: '0.8rem',
      fontWeight: 600,
      color: '#8888a0',
      marginBottom: '0.5rem',
      textTransform: 'uppercase',
      letterSpacing: '1px'
    },
    input: {
      width: '100%',
      padding: '0.875rem 1rem',
      background: '#1a1a25',
      border: '1px solid rgba(0, 245, 255, 0.2)',
      borderRadius: '8px',
      color: '#e0e0e8',
      fontSize: '1rem',
      fontFamily: 'inherit',
      transition: 'all 0.15s ease',
      outline: 'none'
    },
    select: {
      width: '100%',
      padding: '0.875rem 1rem',
      background: '#1a1a25',
      border: '1px solid rgba(0, 245, 255, 0.2)',
      borderRadius: '8px',
      color: '#e0e0e8',
      fontSize: '1rem',
      fontFamily: 'inherit',
      cursor: 'pointer',
      outline: 'none'
    },
    formRow: {
      display: 'grid',
      gridTemplateColumns: '1fr 1fr',
      gap: '1rem'
    },
    btn: {
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      gap: '0.5rem',
      padding: '1rem 2rem',
      border: 'none',
      borderRadius: '8px',
      fontFamily: "'Orbitron', monospace",
      fontSize: '0.85rem',
      fontWeight: 600,
      letterSpacing: '1px',
      textTransform: 'uppercase',
      cursor: 'pointer',
      transition: 'all 0.15s ease'
    },
    btnPrimary: {
      background: 'linear-gradient(135deg, #00f5ff, #ff00ff)',
      color: '#0a0a0f',
      boxShadow: '0 0 20px rgba(0, 245, 255, 0.5)',
      width: '100%',
      marginTop: '1rem'
    },
    btnSecondary: {
      background: 'transparent',
      border: '2px solid #00f5ff',
      color: '#00f5ff',
      padding: '0.5rem 1rem'
    },
    tabs: {
      display: 'flex',
      gap: '0.25rem',
      padding: '0.75rem 1rem',
      background: 'rgba(18, 18, 26, 0.8)',
      borderBottom: '1px solid rgba(255, 255, 255, 0.05)'
    },
    tab: {
      padding: '0.5rem 1rem',
      background: 'transparent',
      border: '1px solid transparent',
      borderRadius: '6px',
      color: '#8888a0',
      fontFamily: "'JetBrains Mono', monospace",
      fontSize: '0.75rem',
      cursor: 'pointer',
      transition: 'all 0.15s ease'
    },
    tabActive: {
      background: 'rgba(0, 245, 255, 0.1)',
      borderColor: '#00f5ff',
      color: '#00f5ff'
    },
    stepCard: {
      background: '#1a1a25',
      borderRadius: '8px',
      overflow: 'hidden',
      border: '1px solid rgba(0, 245, 255, 0.1)',
      marginBottom: '1rem',
      transition: 'border-color 0.15s ease'
    },
    stepHeader: {
      display: 'flex',
      alignItems: 'center',
      gap: '1rem',
      padding: '1rem',
      background: 'rgba(0, 245, 255, 0.05)',
      cursor: 'pointer'
    },
    stepNumber: {
      width: '32px',
      height: '32px',
      background: 'linear-gradient(135deg, #00f5ff, #ff00ff)',
      borderRadius: '8px',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      fontFamily: "'Orbitron', monospace",
      fontWeight: 700,
      color: '#0a0a0f',
      fontSize: '0.9rem'
    },
    stepTitle: {
      flex: 1,
      fontFamily: "'Orbitron', monospace",
      fontSize: '0.85rem',
      textTransform: 'uppercase',
      letterSpacing: '1px'
    },
    stepContent: {
      padding: '1rem',
      borderTop: '1px solid rgba(255, 255, 255, 0.05)'
    },
    codeBlock: {
      background: '#0a0a0f',
      borderRadius: '8px',
      padding: '1rem',
      fontFamily: "'JetBrains Mono', monospace",
      fontSize: '0.8rem',
      lineHeight: 1.7,
      overflow: 'auto',
      whiteSpace: 'pre-wrap',
      wordBreak: 'break-word'
    },
    loading: {
      position: 'absolute',
      inset: 0,
      background: 'rgba(10, 10, 15, 0.95)',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      gap: '1.5rem',
      zIndex: 20
    },
    spinner: {
      width: '60px',
      height: '60px',
      border: '3px solid #1a1a25',
      borderTopColor: '#00f5ff',
      borderRadius: '50%',
      animation: 'spin 1s linear infinite'
    },
    toast: {
      position: 'fixed',
      bottom: '2rem',
      right: '2rem',
      background: 'rgba(15, 15, 24, 0.95)',
      border: '1px solid',
      borderRadius: '8px',
      padding: '1rem 1.5rem',
      display: 'flex',
      alignItems: 'center',
      gap: '1rem',
      zIndex: 100,
      animation: 'slideIn 0.3s ease',
      backdropFilter: 'blur(10px)'
    },
    feedbackSection: {
      marginTop: '1.5rem',
      paddingTop: '1.5rem',
      borderTop: '1px solid rgba(255, 255, 255, 0.05)'
    },
    ratingGroup: {
      display: 'flex',
      alignItems: 'center',
      gap: '1rem',
      marginBottom: '1rem'
    },
    ratingLabel: {
      flex: '0 0 100px',
      fontSize: '0.85rem',
      color: '#8888a0'
    },
    stars: {
      display: 'flex',
      gap: '0.25rem'
    },
    star: {
      background: 'none',
      border: 'none',
      color: '#555566',
      fontSize: '1.25rem',
      cursor: 'pointer',
      transition: 'all 0.15s ease',
      padding: 0
    },
    starActive: {
      color: '#f0ff00',
      textShadow: '0 0 10px rgba(240, 255, 0, 0.5)'
    },
    slider: {
      flex: 1,
      WebkitAppearance: 'none',
      height: '6px',
      background: '#1a1a25',
      borderRadius: '3px',
      outline: 'none'
    },
    emptyState: {
      textAlign: 'center',
      padding: '3rem',
      color: '#555566'
    }
  };

  // CSS Animations
  const keyframes = `
    @keyframes pulse {
      0%, 100% { box-shadow: 0 0 20px rgba(0, 245, 255, 0.5); }
      50% { box-shadow: 0 0 30px rgba(0, 245, 255, 0.8); }
    }
    @keyframes spin {
      to { transform: rotate(360deg); }
    }
    @keyframes slideIn {
      from { opacity: 0; transform: translateX(100%); }
      to { opacity: 1; transform: translateX(0); }
    }
    @media (max-width: 1024px) {
      .main-grid { grid-template-columns: 1fr !important; }
    }
  `;

  return (
    <div style={styles.container}>
      <style>{keyframes}</style>
      <div style={styles.grid}></div>

      {/* Header */}
      <header style={styles.header}>
        <div style={styles.logo}>
          <div style={styles.logoIcon}>🧠</div>
          <div>
            <h1 style={styles.title}>AGI PROTOCOL GENERATOR</h1>
            <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: '0.7rem', color: '#00f5ff' }}>
              v2.0.0 | FINE-TUNING INTELLIGENCE
            </span>
          </div>
        </div>
        <div style={styles.statsContainer}>
          <div style={styles.stat}>
            <div style={styles.statValue}>{stats.total}</div>
            <div style={styles.statLabel}>Protocols</div>
          </div>
          <div style={styles.stat}>
            <div style={styles.statValue}>{stats.avgClarity.toFixed(1)}</div>
            <div style={styles.statLabel}>Avg Clarity</div>
          </div>
          <div style={styles.stat}>
            <div style={styles.statValue}>{stats.successRate.toFixed(0)}%</div>
            <div style={styles.statLabel}>Success Rate</div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main style={styles.main} className="main-grid">
        {/* Input Panel */}
        <div style={styles.panel}>
          <div style={styles.panelGlow}></div>
          <div style={styles.panelHeader}>
            <h2 style={styles.panelTitle}>⚙️ PROBLEM CONFIGURATION</h2>
          </div>
          <div style={styles.panelBody}>
            <div style={styles.formRow}>
              <div style={styles.formGroup}>
                <label style={styles.label}>Domain</label>
                <select
                  style={styles.select}
                  value={formData.domain}
                  onChange={(e) => setFormData({...formData, domain: e.target.value})}
                >
                  <option value="nlp">Natural Language Processing</option>
                  <option value="computer_vision">Computer Vision</option>
                  <option value="audio">Audio Processing</option>
                  <option value="multimodal">Multimodal</option>
                  <option value="reinforcement_learning">Reinforcement Learning</option>
                  <option value="time_series">Time Series</option>
                  <option value="tabular">Tabular Data</option>
                  <option value="generative">Generative Models</option>
                </select>
              </div>
              <div style={styles.formGroup}>
                <label style={styles.label}>Task *</label>
                <input
                  style={styles.input}
                  type="text"
                  placeholder="e.g., sentiment analysis, object detection..."
                  value={formData.task}
                  onChange={(e) => setFormData({...formData, task: e.target.value})}
                />
              </div>
            </div>

            <div style={styles.formGroup}>
              <label style={styles.label}>Base Model *</label>
              <input
                style={styles.input}
                type="text"
                placeholder="e.g., BERT-base, ResNet-50, GPT-2, LLaMA-7B..."
                value={formData.modelType}
                onChange={(e) => setFormData({...formData, modelType: e.target.value})}
              />
            </div>

            <div style={styles.formRow}>
              <div style={styles.formGroup}>
                <label style={styles.label}>Dataset Size</label>
                <input
                  style={styles.input}
                  type="number"
                  min="100"
                  value={formData.datasetSize}
                  onChange={(e) => setFormData({...formData, datasetSize: parseInt(e.target.value) || 0})}
                />
              </div>
              <div style={styles.formGroup}>
                <label style={styles.label}>Number of Classes</label>
                <input
                  style={styles.input}
                  type="number"
                  min="2"
                  value={formData.numClasses}
                  onChange={(e) => setFormData({...formData, numClasses: parseInt(e.target.value) || 2})}
                />
              </div>
            </div>

            <div style={styles.formRow}>
              <div style={styles.formGroup}>
                <label style={styles.label}>Primary Metric</label>
                <select
                  style={styles.select}
                  value={formData.primaryMetric}
                  onChange={(e) => setFormData({...formData, primaryMetric: e.target.value})}
                >
                  <option value="accuracy">Accuracy</option>
                  <option value="f1">F1 Score</option>
                  <option value="precision">Precision</option>
                  <option value="recall">Recall</option>
                  <option value="mAP">mAP (Object Detection)</option>
                  <option value="perplexity">Perplexity</option>
                  <option value="bleu">BLEU Score</option>
                  <option value="rouge">ROUGE Score</option>
                </select>
              </div>
              <div style={styles.formGroup}>
                <label style={styles.label}>Target Value</label>
                <input
                  style={styles.input}
                  type="number"
                  step="0.01"
                  min="0"
                  max="1"
                  value={formData.targetValue}
                  onChange={(e) => setFormData({...formData, targetValue: parseFloat(e.target.value) || 0})}
                />
              </div>
            </div>

            <div style={styles.formRow}>
              <div style={styles.formGroup}>
                <label style={styles.label}>Max Training Time (h)</label>
                <input
                  style={styles.input}
                  type="number"
                  min="1"
                  value={formData.maxTime}
                  onChange={(e) => setFormData({...formData, maxTime: parseInt(e.target.value) || 1})}
                />
              </div>
              <div style={styles.formGroup}>
                <label style={styles.label}>GPU Memory (GB)</label>
                <input
                  style={styles.input}
                  type="number"
                  min="4"
                  value={formData.gpuMemory}
                  onChange={(e) => setFormData({...formData, gpuMemory: parseInt(e.target.value) || 4})}
                />
              </div>
            </div>

            <div style={styles.formGroup}>
              <label style={styles.label}>Framework</label>
              <select
                style={styles.select}
                value={formData.framework}
                onChange={(e) => setFormData({...formData, framework: e.target.value})}
              >
                <option value="pytorch">PyTorch</option>
                <option value="tensorflow">TensorFlow</option>
                <option value="jax">JAX</option>
                <option value="huggingface">Hugging Face Transformers</option>
              </select>
            </div>

            <div style={styles.formGroup}>
              <label style={styles.label}>Additional Context (optional)</label>
              <textarea
                style={{...styles.input, minHeight: '80px', resize: 'vertical', fontFamily: "'JetBrains Mono', monospace", fontSize: '0.85rem'}}
                placeholder="Any specific requirements, constraints, or context..."
                value={formData.additionalContext}
                onChange={(e) => setFormData({...formData, additionalContext: e.target.value})}
              />
            </div>

            <button
              style={{
                ...styles.btn,
                ...styles.btnPrimary,
                opacity: loading ? 0.7 : 1,
                cursor: loading ? 'not-allowed' : 'pointer'
              }}
              onClick={generateProtocol}
              disabled={loading}
            >
              {loading ? '⏳ GENERATING...' : '⚡ GENERATE PROTOCOL'}
            </button>
          </div>
        </div>

        {/* Output Panel */}
        <div style={{...styles.panel, display: 'flex', flexDirection: 'column'}}>
          <div style={styles.panelGlow}></div>
          <div style={styles.panelHeader}>
            <h2 style={styles.panelTitle}>📄 GENERATED PROTOCOL</h2>
            {protocol && (
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button style={styles.btnSecondary} onClick={copyProtocol}>📋 Copy</button>
              </div>
            )}
          </div>

          {protocol && (
            <div style={styles.tabs}>
              {['visual', 'json', 'yaml'].map(tab => (
                <button
                  key={tab}
                  style={{...styles.tab, ...(activeTab === tab ? styles.tabActive : {})}}
                  onClick={() => setActiveTab(tab)}
                >
                  {tab.toUpperCase()}
                </button>
              ))}
            </div>
          )}

          <div style={{...styles.panelBody, flex: 1, position: 'relative'}}>
            {loading && (
              <div style={styles.loading}>
                <div style={styles.spinner}></div>
                <div style={{ fontFamily: "'Orbitron', monospace", color: '#00f5ff', fontSize: '0.9rem', letterSpacing: '2px' }}>
                  GENERATING PROTOCOL...
                </div>
              </div>
            )}

            {!protocol && !loading && (
              <div style={styles.emptyState}>
                <div style={{ fontSize: '4rem', marginBottom: '1rem', opacity: 0.3 }}>🤖</div>
                <h3 style={{ fontFamily: "'Orbitron', monospace", fontSize: '1.1rem', marginBottom: '0.5rem', color: '#8888a0' }}>
                  No Protocol Generated
                </h3>
                <p>Configure your problem and click "Generate Protocol" to get started.</p>
              </div>
            )}

            {protocol && activeTab === 'visual' && (
              <div>
                {/* Protocol ID */}
                <div style={{ marginBottom: '1rem', padding: '0.75rem', background: 'rgba(0, 245, 255, 0.1)', borderRadius: '8px', fontFamily: "'JetBrains Mono', monospace", fontSize: '0.8rem' }}>
                  <span style={{ color: '#8888a0' }}>ID: </span>
                  <span style={{ color: '#00f5ff' }}>{protocol.protocol_id}</span>
                  <span style={{ color: '#8888a0', marginLeft: '1rem' }}>Version: </span>
                  <span style={{ color: '#ff00ff' }}>{protocol.protocol_version}</span>
                </div>

                {/* Problem Summary */}
                {protocol.problem_summary && (
                  <div style={{ marginBottom: '1.5rem', padding: '1rem', background: '#1a1a25', borderRadius: '8px', borderLeft: '3px solid #ff00ff' }}>
                    <h4 style={{ color: '#ff00ff', fontFamily: "'Orbitron', monospace", fontSize: '0.8rem', marginBottom: '0.5rem' }}>PROBLEM SUMMARY</h4>
                    <p style={{ margin: 0, fontSize: '0.9rem', lineHeight: 1.6 }}>{protocol.problem_summary}</p>
                  </div>
                )}

                {/* Steps */}
                {protocol.steps?.map((step, index) => (
                  <div key={index} style={styles.stepCard}>
                    <div style={styles.stepHeader} onClick={() => toggleStep(index)}>
                      <div style={styles.stepNumber}>{index + 1}</div>
                      <div style={styles.stepTitle}>{step.step_name?.replace(/_/g, ' ')}</div>
                      <span style={{ color: '#00f5ff', transform: expandedSteps[index] ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 0.15s' }}>
                        ▼
                      </span>
                    </div>
                    {expandedSteps[index] && (
                      <div style={styles.stepContent}>
                        {step.description && (
                          <p style={{ margin: '0 0 1rem', color: '#8888a0', fontSize: '0.9rem' }}>{step.description}</p>
                        )}

                        {step.actions?.length > 0 && (
                          <div style={{ marginBottom: '1rem' }}>
                            <h5 style={{ color: '#00f5ff', fontSize: '0.75rem', marginBottom: '0.5rem', textTransform: 'uppercase' }}>Actions</h5>
                            {step.actions.map((action, i) => (
                              <div key={i} style={{ padding: '0.5rem', background: '#12121a', borderRadius: '6px', marginBottom: '0.5rem', fontSize: '0.85rem' }}>
                                <span style={{ color: '#00f5ff', fontFamily: "'JetBrains Mono', monospace" }}>{action.action}</span>
                                {action.parameters && (
                                  <span style={{ color: '#555566', marginLeft: '0.5rem', fontFamily: "'JetBrains Mono', monospace", fontSize: '0.8rem' }}>
                                    {JSON.stringify(action.parameters)}
                                  </span>
                                )}
                                {action.rationale && (
                                  <p style={{ margin: '0.25rem 0 0', color: '#8888a0', fontSize: '0.8rem', fontStyle: 'italic' }}>{action.rationale}</p>
                                )}
                              </div>
                            ))}
                          </div>
                        )}

                        {step.hyperparameters && (
                          <div style={{ marginBottom: '1rem' }}>
                            <h5 style={{ color: '#ff00ff', fontSize: '0.75rem', marginBottom: '0.5rem', textTransform: 'uppercase' }}>Hyperparameters</h5>
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '0.5rem' }}>
                              {Object.entries(step.hyperparameters).map(([key, value]) => (
                                <div key={key} style={{ padding: '0.5rem', background: '#12121a', borderRadius: '6px', fontSize: '0.8rem', fontFamily: "'JetBrains Mono', monospace" }}>
                                  <span style={{ color: '#00f5ff' }}>{key}:</span> <span style={{ color: '#00ff88' }}>{JSON.stringify(value)}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {step.metrics?.length > 0 && (
                          <div>
                            <h5 style={{ color: '#f0ff00', fontSize: '0.75rem', marginBottom: '0.5rem', textTransform: 'uppercase' }}>Metrics</h5>
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                              {step.metrics.map((metric, i) => (
                                <span key={i} style={{ padding: '0.25rem 0.75rem', background: 'rgba(240, 255, 0, 0.1)', border: '1px solid rgba(240, 255, 0, 0.3)', borderRadius: '4px', fontSize: '0.8rem', color: '#f0ff00' }}>
                                  {metric}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}

                        {step.estimated_time && (
                          <p style={{ margin: '0.5rem 0 0', color: '#8888a0', fontSize: '0.8rem' }}>
                            ⏱️ Estimated time: <span style={{ color: '#00f5ff' }}>{step.estimated_time}</span>
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                ))}

                {/* Metadata */}
                {protocol.metadata && (
                  <div style={{ marginTop: '1.5rem', padding: '1rem', background: '#1a1a25', borderRadius: '8px', border: '1px solid rgba(0, 245, 255, 0.2)' }}>
                    <h4 style={{ color: '#00f5ff', fontFamily: "'Orbitron', monospace", fontSize: '0.8rem', marginBottom: '1rem' }}>📊 METADATA</h4>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '1rem', fontSize: '0.85rem' }}>
                      {protocol.metadata.estimated_total_time && (
                        <div><span style={{ color: '#8888a0' }}>Total Time:</span> <span style={{ color: '#00ff88' }}>{protocol.metadata.estimated_total_time}</span></div>
                      )}
                      {protocol.metadata.memory_requirements && (
                        <div><span style={{ color: '#8888a0' }}>Memory:</span> <span style={{ color: '#00ff88' }}>{protocol.metadata.memory_requirements}</span></div>
                      )}
                    </div>
                    {protocol.metadata.optimization_tips?.length > 0 && (
                      <div style={{ marginTop: '1rem' }}>
                        <span style={{ color: '#f0ff00', fontSize: '0.75rem' }}>💡 Tips:</span>
                        <ul style={{ margin: '0.5rem 0 0', paddingLeft: '1.25rem', color: '#8888a0', fontSize: '0.85rem' }}>
                          {protocol.metadata.optimization_tips.map((tip, i) => (
                            <li key={i}>{tip}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}

                {/* Feedback Section */}
                {!feedbackSubmitted && (
                  <div style={styles.feedbackSection}>
                    <h3 style={{ fontFamily: "'Orbitron', monospace", fontSize: '0.9rem', color: '#ff00ff', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      💬 RATE THIS PROTOCOL
                    </h3>

                    <div style={styles.ratingGroup}>
                      <span style={styles.ratingLabel}>Clarity</span>
                      <div style={styles.stars}>
                        {[1, 2, 3, 4, 5].map(v => (
                          <button
                            key={v}
                            style={{...styles.star, ...(feedback.clarity >= v ? styles.starActive : {})}}
                            onClick={() => setFeedback({...feedback, clarity: v})}
                          >
                            ★
                          </button>
                        ))}
                      </div>
                      <span style={{ fontFamily: "'JetBrains Mono', monospace", color: '#00f5ff', minWidth: '30px' }}>{feedback.clarity}</span>
                    </div>

                    <div style={styles.ratingGroup}>
                      <span style={styles.ratingLabel}>Completeness</span>
                      <input
                        type="range"
                        min="0"
                        max="100"
                        value={feedback.completeness}
                        onChange={(e) => setFeedback({...feedback, completeness: parseInt(e.target.value)})}
                        style={styles.slider}
                      />
                      <span style={{ fontFamily: "'JetBrains Mono', monospace", color: '#00f5ff', minWidth: '45px' }}>{feedback.completeness}%</span>
                    </div>

                    <div style={styles.ratingGroup}>
                      <span style={styles.ratingLabel}>Execution</span>
                      <div style={{ display: 'flex', gap: '0.5rem' }}>
                        <button
                          style={{
                            ...styles.btnSecondary,
                            background: feedback.success === true ? 'rgba(0, 255, 136, 0.2)' : 'transparent',
                            borderColor: feedback.success === true ? '#00ff88' : '#00f5ff',
                            color: feedback.success === true ? '#00ff88' : '#00f5ff'
                          }}
                          onClick={() => setFeedback({...feedback, success: true})}
                        >
                          ✓ Success
                        </button>
                        <button
                          style={{
                            ...styles.btnSecondary,
                            background: feedback.success === false ? 'rgba(255, 0, 68, 0.2)' : 'transparent',
                            borderColor: feedback.success === false ? '#ff0044' : '#00f5ff',
                            color: feedback.success === false ? '#ff0044' : '#00f5ff'
                          }}
                          onClick={() => setFeedback({...feedback, success: false})}
                        >
                          ✗ Failed
                        </button>
                      </div>
                    </div>

                    <button
                      style={{...styles.btn, background: 'linear-gradient(135deg, #00ff88, #00f5ff)', color: '#0a0a0f', width: '100%', marginTop: '1rem'}}
                      onClick={submitFeedback}
                    >
                      📤 SUBMIT FEEDBACK
                    </button>
                  </div>
                )}

                {feedbackSubmitted && (
                  <div style={{ marginTop: '1.5rem', padding: '1rem', background: 'rgba(0, 255, 136, 0.1)', border: '1px solid rgba(0, 255, 136, 0.3)', borderRadius: '8px', textAlign: 'center' }}>
                    <span style={{ color: '#00ff88', fontSize: '1.5rem' }}>✓</span>
                    <p style={{ margin: '0.5rem 0 0', color: '#00ff88' }}>Feedback submitted! Thank you for helping improve the system.</p>
                  </div>
                )}
              </div>
            )}

            {protocol && activeTab === 'json' && (
              <div style={styles.codeBlock}>
                <pre style={{ margin: 0 }}>{JSON.stringify(protocol, null, 2)}</pre>
              </div>
            )}

            {protocol && activeTab === 'yaml' && (
              <div style={styles.codeBlock}>
                <pre style={{ margin: 0 }}>{jsonToYaml(protocol)}</pre>
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Toast */}
      {toast && (
        <div style={{
          ...styles.toast,
          borderColor: toast.type === 'success' ? '#00ff88' : '#ff0044'
        }}>
          <span style={{ fontSize: '1.25rem' }}>{toast.type === 'success' ? '✓' : '⚠'}</span>
          <span style={{ flex: 1, fontSize: '0.9rem' }}>{toast.message}</span>
          <button
            style={{ background: 'none', border: 'none', color: '#8888a0', cursor: 'pointer', padding: 0 }}
            onClick={() => setToast(null)}
          >
            ✕
          </button>
        </div>
      )}
    </div>
  );
};

export default AGIProtocolGenerator;