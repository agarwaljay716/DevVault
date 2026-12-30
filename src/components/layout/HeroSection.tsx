import { ArrowRight, BookOpen, Check, Command, FileCode2, FolderGit2, GitBranch, Play, Sparkles, Terminal } from 'lucide-react';
import { DevResource } from '@/types/devvault';

interface HeroSectionProps {
  totalResources: number;
  featuredResources: DevResource[];
  onExplore: () => void;
  onDiscoverCollections: () => void;
  onSelectCategory: (category: DevResource['category']) => void;
}

const codeLines = [
  ['01', 'const', ' vault =', ' await', ' devvault.connect();'],
  ['02', '', 'const resources =', ' await', ' vault.search({'],
  ['03', '', '  query:', ' "system design"', ',' ],
  ['04', '', '  level:', ' "intermediate"', ',' ],
  ['05', '', '});', '', ''],
];

export function HeroSection({ totalResources, featuredResources, onExplore, onDiscoverCollections }: HeroSectionProps) {
  const featured = featuredResources.slice(0, 3);
  return <section id="top" className="patch-hero">
    <div className="patch-hero-glow patch-hero-glow-one" /><div className="patch-hero-glow patch-hero-glow-two" />
    <div className="patch-hero-inner">
      <div className="patch-hero-copy">
        <div className="patch-kicker"><span className="pulse-dot" /> THE DEVELOPER KNOWLEDGE BASE</div>
        <h1>Build with clarity.<br /><span>Ship what matters.</span></h1>
        <p>DevVault gives you a focused command center for the tools, code, books, and roadmaps that move your engineering work forward.</p>
        <div className="patch-hero-actions"><button onClick={onExplore} className="patch-button patch-button-lime">Explore the vault <ArrowRight size={16} /></button><button onClick={onDiscoverCollections} className="patch-button patch-button-ghost"><Play size={14} /> See how it works</button></div>
        <div className="patch-proof"><div className="avatar-stack"><span>JS</span><span>TS</span><span>AI</span></div><span>Trusted by curious developers</span><i /> <strong>{totalResources}+ resources indexed</strong></div>
      </div>
      <div className="patch-workspace-wrap">
        <div className="patch-workspace-orbit" /><div className="patch-workspace">
          <div className="workspace-topbar"><div className="traffic-lights"><i /><i /><i /></div><span><FolderGit2 size={13} /> devvault / personal-workspace</span><span className="workspace-branch"><GitBranch size={12} /> main</span></div>
          <div className="workspace-body"><aside className="workspace-files"><small>EXPLORER</small><p><FolderGit2 size={13} /> devvault</p><p className="file-active"><FileCode2 size={13} /> resources.ts</p><p><FileCode2 size={13} /> roadmaps.ts</p><p><BookOpen size={13} /> library.md</p><div className="file-divider" /><small>RECENT</small><p><Command size={13} /> system-design</p><p><Terminal size={13} /> interview-prep</p></aside><div className="workspace-editor"><div className="editor-tabs"><span className="active"><FileCode2 size={12} /> resources.ts</span><span>roadmaps.ts</span></div><div className="code-block">{codeLines.map(([line, first, second, third, fourth]) => <div key={line}><em>{line}</em><code><b>{first}</b><span>{second}</span><strong>{third}</strong><mark>{fourth}</mark></code></div>)}<div className="typing-caret" /></div><div className="editor-status"><span><Check size={12} /> Ready</span><span>UTF-8</span><span>Ln 24, Col 18</span></div></div></div>
          <div className="workspace-agent"><div className="agent-heading"><span className="agent-spark"><Sparkles size={14} /></span><div><strong>DevVault agent</strong><small>Knowledge assistant</small></div><span className="agent-live">LIVE</span></div><div className="agent-message"><span className="agent-avatar">✦</span><p>I found 12 resources that match your system design track. Want me to organize them into a learning path?</p></div><div className="agent-result"><div><span className="result-icon"><Check size={13} /></span><span><strong>12 resources matched</strong><small>Docs · Repos · Books</small></span></div><ArrowRight size={14} /></div><button className="agent-input">Ask your vault anything... <span>↵</span></button></div>
        </div>
      </div>
    </div>
    <div className="patch-logo-row"><span>Everything you need to keep moving</span><div><b>TOOLS</b><b>REPOSITORIES</b><b>BOOKS</b><b>ROADMAPS</b><b>COMMUNITY</b></div></div>
    {featured.length > 0 && <div className="patch-featured-row">{featured.map((item, index) => <div key={item.id} className="patch-feature-card"><span className={`feature-number n${index}`}>0{index + 1}</span><div><small>{item.category.replace('-', ' ')}</small><strong>{item.title}</strong></div><ArrowRight size={15} /></div>)}</div>}
  </section>;
}
