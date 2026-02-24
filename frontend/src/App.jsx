import { useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Link, useLocation } from 'react-router-dom';
import { Activity, LayoutDashboard, ShieldPlus, Map, HeartPulse, CloudRain, Droplets, Radio } from 'lucide-react';

import Dashboard from './components/Dashboard';
import OverloadPrediction from './components/OverloadPrediction';
import AmbulanceRouting from './components/AmbulanceRouting';
import TriageAI from './components/TriageAI';
import OutbreakWarning from './components/OutbreakWarning';
import ResourceBalancer from './components/ResourceBalancer';
import AgencyApiFeed from './components/AgencyApiFeed';

const SidebarLink = ({ to, icon, label, currentPath }) => {
  const isActive = currentPath === to;
  return (
    <Link
      to={to}
      className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-colors font-medium ${isActive
        ? 'bg-blue-600/20 text-blue-400 border border-blue-500/30'
        : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200 border border-transparent'
        }`}
    >
      {icon}
      {label}
    </Link>
  );
};

const AppLayout = () => {
  const location = useLocation();

  return (
    <div className="flex bg-[#0f172a] min-h-screen text-slate-100 font-sans selection:bg-blue-500/30">
      {/* Sidebar */}
      <aside className="w-64 bg-slate-900 border-r border-slate-800 flex flex-col hidden md:flex sticky top-0 h-screen">
        <div className="p-6 border-b border-slate-800 flex items-center gap-3">
          <div className="bg-blue-600 p-2 rounded-lg shadow-lg shadow-blue-500/20">
            <Activity className="text-white w-6 h-6" />
          </div>
          <div>
            <h1 className="font-black tracking-tight text-white leading-tight">MEDAIGENCY<span className="text-blue-500">_</span></h1>
            <p className="text-[10px] uppercase font-bold text-slate-500 tracking-widest">Disaster Command</p>
          </div>
        </div>

        <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
          <SidebarLink to="/" icon={<LayoutDashboard size={20} />} label="Command Center" currentPath={location.pathname} />
          <SidebarLink to="/overload" icon={<ShieldPlus size={20} />} label="Overload Prediction" currentPath={location.pathname} />
          <SidebarLink to="/routing" icon={<Map size={20} />} label="Smart Routing" currentPath={location.pathname} />
          <SidebarLink to="/triage" icon={<HeartPulse size={20} />} label="AI Triage" currentPath={location.pathname} />
          <SidebarLink to="/outbreak" icon={<CloudRain size={20} />} label="Outbreak Warning" currentPath={location.pathname} />
          <div className="pt-3 border-t border-slate-800 mt-2">
            <p className="text-[10px] uppercase text-slate-600 font-bold tracking-widest px-4 pb-2">New Modules</p>
            <SidebarLink to="/resources" icon={<Droplets size={20} />} label="Resource Balancer" currentPath={location.pathname} />
            <SidebarLink to="/agency-feed" icon={<Radio size={20} />} label="Agency API Feed" currentPath={location.pathname} />
          </div>
        </nav>

        <div className="p-4 border-t border-slate-800">
          <div className="bg-slate-800 p-4 rounded-xl border border-slate-700">
            <div className="flex items-center gap-2 mb-2">
              <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
              <span className="text-xs font-bold text-slate-300 uppercase tracking-wider">System Online</span>
            </div>
            <p className="text-[10px] text-slate-500 font-mono">NODE: PRD-US-EAST-1<br />VERS: DEMO-v1.0.0</p>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0">
        <header className="bg-slate-900/50 backdrop-blur-md border-b border-slate-800 p-4 flex items-center justify-between sticky top-0 z-50">
          <div className="flex items-center gap-3 md:hidden">
            <Activity className="text-blue-500 w-6 h-6" />
            <span className="font-bold">MEDAIGENCY_</span>
          </div>

          <h2 className="text-lg font-bold text-slate-200 hidden md:block">
            {location.pathname === '/' && 'Global Dashboard'}
            {location.pathname === '/overload' && 'Hospital Capacity Forecast'}
            {location.pathname === '/routing' && 'Ambulance Dispatch Control'}
            {location.pathname === '/triage' && 'Field Patient Triage'}
            {location.pathname === '/outbreak' && 'Epidemiological Heatmap'}
            {location.pathname === '/resources' && 'Supply Chain Resource Balancer'}
            {location.pathname === '/agency-feed' && 'Multi-Agency Dispatch Feed'}
          </h2>

          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 bg-slate-800 border border-slate-700 px-3 py-1.5 rounded-full">
              <div className="w-1.5 h-1.5 rounded-full bg-blue-500"></div>
              <span className="text-xs font-medium text-slate-400">Secure Comm</span>
            </div>
          </div>
        </header>

        <div className="p-6 lg:p-10 flex-1 overflow-x-hidden">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/overload" element={<OverloadPrediction />} />
            <Route path="/routing" element={<AmbulanceRouting />} />
            <Route path="/triage" element={<TriageAI />} />
            <Route path="/outbreak" element={<OutbreakWarning />} />
            <Route path="/resources" element={<ResourceBalancer />} />
            <Route path="/agency-feed" element={<AgencyApiFeed />} />
          </Routes>
        </div>
      </main>
    </div>
  );
};

const App = () => (
  <Router>
    <AppLayout />
  </Router>
);

export default App;
