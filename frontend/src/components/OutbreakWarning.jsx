import { useState, useEffect } from 'react';
import {
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
    Cell
} from 'recharts';
import { getOutbreakWarnings, getSystemState } from '../api';
import { AlertOctagon, Info, CloudRain, ShieldAlert, ShieldCheck } from 'lucide-react';

const OutbreakWarning = () => {
    const [data, setData] = useState([]);
    const [isActive, setIsActive] = useState(false);
    const [scenario, setScenario] = useState("None");

    const fetchWarnings = async () => {
        try {
            const stateRes = await getSystemState();
            setIsActive(stateRes.data.is_active);
            setScenario(stateRes.data.scenario);

            if (stateRes.data.is_active) {
                const res = await getOutbreakWarnings();
                setData(res.data);
            }
        } catch (error) {
            console.error(error);
        }
    };

    useEffect(() => {
        fetchWarnings();
        const interval = setInterval(fetchWarnings, 5000); // Slower polling
        return () => clearInterval(interval);
    }, []);

    if (!isActive) {
        return (
            <div className="flex flex-col items-center justify-center p-12 bg-slate-800 rounded-xl border border-slate-700 min-h-[400px]">
                <CloudRain className="w-16 h-16 text-slate-600 mb-4" />
                <h2 className="text-xl font-medium text-slate-400">Epidemiological Surveillance Offline</h2>
                <p className="text-slate-500 mt-2">Activate simulation to monitor regional outbreak risks.</p>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <div className="bg-slate-800 p-4 border border-slate-700 rounded-xl flex items-center gap-4">
                <div className="p-3 bg-indigo-500/20 rounded-lg text-indigo-400">
                    <Info size={24} />
                </div>
                <div>
                    <h3 className="font-medium text-slate-200">Current Context: {scenario}</h3>
                    <p className="text-sm text-slate-400">
                        AI models are monitoring symptom clusters (Fever, Diarrhea, Rash) correlated with environmental factors.
                    </p>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {data.map(area => (
                    <div
                        key={area.area_id}
                        className={`bg-slate-800 p-6 rounded-xl border relative overflow-hidden transition-all ${area.is_high_risk
                            ? 'border-rose-500/50 shadow-[0_0_15px_rgba(244,63,94,0.15)] ring-1 ring-rose-500/50'
                            : 'border-slate-700'
                            }`}
                    >
                        {area.is_high_risk && (
                            <div className="absolute top-0 right-0 bg-rose-600 px-4 py-1 text-xs font-bold uppercase tracking-widest rounded-bl-xl shadow-lg flex items-center gap-2">
                                <AlertOctagon size={14} /> Critical Alert
                            </div>
                        )}

                        <h3 className="text-xl font-bold text-slate-200 mb-1">{area.name} Sector</h3>
                        <div className="flex items-center gap-2 mt-2 mb-6">
                            <span className={`px-2 py-1 text-xs font-bold rounded flex items-center gap-1 ${area.likely_disease !== 'None Detected' ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30' : 'bg-slate-700 text-slate-400'
                                }`}>
                                {area.likely_disease === 'None Detected' ? <ShieldCheck size={14} /> : <ShieldAlert size={14} />}
                                {area.likely_disease}
                            </span>
                            <span className="text-slate-500 text-sm">| Risk: {area.risk_level}</span>
                        </div>

                        <div className="h-40">
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart
                                    data={[
                                        { name: 'Fever', count: area.stats.fever, fill: '#ef4444' }, // red
                                        { name: 'Diarrhea', count: area.stats.diarrhea, fill: '#8b5cf6' }, // violet
                                        { name: 'Rash', count: area.stats.rash, fill: '#f59e0b' } // amber
                                    ]}
                                    margin={{ top: 0, right: 0, left: -20, bottom: 0 }}
                                >
                                    <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
                                    <XAxis dataKey="name" stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} />
                                    <YAxis stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} />
                                    <Tooltip
                                        cursor={{ fill: '#334155', opacity: 0.4 }}
                                        contentStyle={{ backgroundColor: '#1e293b', borderColor: '#475569', borderRadius: '8px', color: '#f8fafc' }}
                                    />
                                    <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                                        {
                                            [
                                                { name: 'Fever', count: area.stats.fever, fill: '#ef4444' },
                                                { name: 'Diarrhea', count: area.stats.diarrhea, fill: '#8b5cf6' },
                                                { name: 'Rash', count: area.stats.rash, fill: '#f59e0b' }
                                            ].map((entry, index) => (
                                                <Cell key={`cell-${index}`} fill={entry.fill} />
                                            ))
                                        }
                                    </Bar>
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};

export default OutbreakWarning;
