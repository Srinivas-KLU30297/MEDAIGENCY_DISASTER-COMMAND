import { useState, useEffect } from 'react';
import {
    Play,
    Square,
    RefreshCw,
    AlertTriangle,
    Activity,
    Users,
    Wind,
    Ambulance
} from 'lucide-react';
import {
    getDashboardKpis,
    getSystemState,
    updateSystemState,
    resetSystemState
} from '../api';

const Dashboard = () => {
    const [kpis, setKpis] = useState(null);
    const [state, setState] = useState({ scenario: 'None', severity: 1, is_active: false });

    const fetchData = async () => {
        try {
            const stateRes = await getSystemState();
            setState(stateRes.data);
            const kpiRes = await getDashboardKpis();
            setKpis(kpiRes.data);
        } catch (error) {
            console.error("Error fetching dashboard data", error);
        }
    };

    useEffect(() => {
        fetchData();
        const interval = setInterval(() => {
            if (state.is_active) {
                fetchData();
            }
        }, 2000);
        return () => clearInterval(interval);
    }, [state.is_active]);

    const handleStart = async () => {
        if (state.scenario === 'None') {
            alert("Please select a scenario first");
            return;
        }
        await updateSystemState({ is_active: true, scenario: state.scenario, severity: state.severity });
        fetchData();
    };

    const handlePause = async () => {
        await updateSystemState({ is_active: false, scenario: state.scenario, severity: state.severity });
        fetchData();
    };

    const handleReset = async () => {
        await resetSystemState();
        fetchData();
    };

    return (
        <div className="space-y-6">
            {/* Control Panel */}
            <div className="bg-slate-800 p-6 rounded-xl border border-slate-700 shadow-lg">
                <div className="flex flex-col md:flex-row justify-between items-center gap-4">
                    <div className="flex gap-4 items-center">
                        <div>
                            <label className="block text-sm font-medium text-slate-400 mb-1">Disaster Scenario</label>
                            <select
                                className="bg-slate-900 border border-slate-700 text-white rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-500"
                                value={state.scenario}
                                onChange={(e) => setState({ ...state, scenario: e.target.value })}
                                disabled={state.is_active}
                            >
                                <option value="None">Select Scenario</option>
                                <option value="Earthquake">Earthquake</option>
                                <option value="Flood">Flood</option>
                                <option value="Pandemic">Pandemic</option>
                            </select>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-slate-400 mb-1">Severity (1-5)</label>
                            <input
                                type="number"
                                min="1" max="5"
                                className="bg-slate-900 border border-slate-700 text-white rounded-lg px-4 py-2 w-24 focus:ring-2 focus:ring-blue-500"
                                value={state.severity}
                                onChange={(e) => setState({ ...state, severity: parseInt(e.target.value) })}
                                disabled={state.is_active}
                            />
                        </div>
                    </div>

                    <div className="flex gap-3">
                        {!state.is_active ? (
                            <button onClick={handleStart} className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white px-6 py-2 rounded-lg font-medium transition-colors">
                                <Play size={18} /> Start Simulation
                            </button>
                        ) : (
                            <button onClick={handlePause} className="flex items-center gap-2 bg-amber-600 hover:bg-amber-500 text-white px-6 py-2 rounded-lg font-medium transition-colors">
                                <Square size={18} /> Pause Data
                            </button>
                        )}
                        <button onClick={handleReset} className="flex items-center gap-2 bg-slate-700 hover:bg-slate-600 text-white px-6 py-2 rounded-lg font-medium transition-colors">
                            <RefreshCw size={18} /> Reset
                        </button>
                    </div>
                </div>
            </div>

            {/* KPI Grid */}
            {kpis && (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                    <KpiCard
                        title="Incoming Patients"
                        value={`${kpis.incoming_patients} /min`}
                        icon={<Users className="text-blue-400" />}
                        trend={state.is_active ? "+↑" : "--"}
                    />
                    <KpiCard
                        title="ICU Occupancy"
                        value={`${kpis.icu_occupancy_pct.toFixed(1)}%`}
                        icon={<Activity className={kpis.icu_occupancy_pct > 80 ? "text-red-400" : "text-emerald-400"} />}
                        alert={kpis.icu_occupancy_pct > 90}
                    />
                    <KpiCard
                        title="Oxygen Usage"
                        value={`${kpis.oxygen_usage_pct.toFixed(1)}%`}
                        icon={<Wind className="text-cyan-400" />}
                        alert={kpis.oxygen_usage_pct > 85}
                    />
                    <KpiCard
                        title="Active Hospital Alerts"
                        value={kpis.active_alerts}
                        icon={<AlertTriangle className={kpis.active_alerts > 0 ? "text-amber-400" : "text-slate-400"} />}
                        alert={kpis.active_alerts > 0}
                    />
                </div>
            )}

            {/* Live Feed Placeholder */}
            <div className="bg-slate-800 p-6 rounded-xl border border-slate-700 shadow-lg min-h-[300px] flex items-center justify-center relative overflow-hidden">
                <div className="absolute inset-0 bg-grid-slate-700/[0.04] bg-[bottom_1px_center]"></div>
                {state.is_active ? (
                    <div className="text-center relative z-10">
                        <div className="w-16 h-16 border-4 border-blue-500/30 border-t-blue-500 rounded-full animate-spin mx-auto mb-4"></div>
                        <h3 className="text-xl font-medium text-slate-200">Simulation Active</h3>
                        <p className="text-slate-400 mt-2">Receiving real-time field data...</p>
                    </div>
                ) : (
                    <div className="text-center relative z-10 opacity-50">
                        <Activity size={48} className="mx-auto mb-4 text-slate-500" />
                        <h3 className="text-xl font-medium text-slate-400">Simulation Standby</h3>
                        <p className="text-slate-500 mt-2">Configure scenario and click Start to begin.</p>
                    </div>
                )}
            </div>
        </div>
    );
};

const KpiCard = ({ title, value, icon, trend, alert }) => (
    <div className={`bg-slate-800 p-6 rounded-xl border transition-all ${alert ? 'border-red-500/50 shadow-[0_0_15px_rgba(239,68,68,0.15)]' : 'border-slate-700 shadow-lg'}`}>
        <div className="flex justify-between items-start">
            <div>
                <p className="text-sm font-medium text-slate-400 mb-1">{title}</p>
                <h3 className="text-3xl font-bold text-white tracking-tight">{value}</h3>
            </div>
            <div className={`p-3 rounded-lg ${alert ? 'bg-red-500/10' : 'bg-slate-700/50'}`}>
                {icon}
            </div>
        </div>
        {trend && (
            <div className="mt-4 text-sm font-medium text-emerald-400">
                {trend}
            </div>
        )}
    </div>
);

export default Dashboard;
