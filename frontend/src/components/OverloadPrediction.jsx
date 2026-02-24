import { useState, useEffect } from 'react';
import {
    LineChart,
    Line,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    Legend,
    ResponsiveContainer
} from 'recharts';
import { getHospitalPredictions, getSystemState } from '../api';
import { ShieldAlert, ShieldCheck, Shield } from 'lucide-react';

const OverloadPrediction = () => {
    const [data, setData] = useState([]);
    const [isActive, setIsActive] = useState(false);

    const fetchPredictions = async () => {
        try {
            const stateRes = await getSystemState();
            setIsActive(stateRes.data.is_active);
            if (stateRes.data.is_active) {
                const res = await getHospitalPredictions();
                setData(res.data);
            }
        } catch (error) {
            console.error("Error fetching predictions", error);
        }
    };

    useEffect(() => {
        fetchPredictions();
        const interval = setInterval(() => {
            fetchPredictions();
        }, 4000); // Poll slower for ML endpoints
        return () => clearInterval(interval);
    }, []);

    if (!isActive) {
        return (
            <div className="flex flex-col items-center justify-center p-12 bg-slate-800 rounded-xl border border-slate-700 min-h-[400px]">
                <Shield className="w-16 h-16 text-slate-600 mb-4" />
                <h2 className="text-xl font-medium text-slate-400">Prediction Engine Offline</h2>
                <p className="text-slate-500 mt-2">Start a disaster simulation to activate predictive models.</p>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {data.map(hospital => (
                    <div
                        key={hospital.id}
                        className={`p-6 rounded-xl border bg-slate-800 transition-colors ${hospital.is_critical
                                ? 'border-red-500/50 shadow-[0_0_15px_rgba(239,68,68,0.1)]'
                                : 'border-slate-700'
                            }`}
                    >
                        <div className="flex justify-between items-start mb-6">
                            <div>
                                <h3 className="text-xl font-bold text-slate-100">{hospital.name}</h3>
                                <p className="text-sm text-slate-400 mt-1">Capacity: {hospital.total_beds} beds</p>
                            </div>
                            <div className={`px-3 py-1 flex items-center gap-2 rounded-full text-sm font-medium border ${hospital.risk_label === 'Critical' ? 'bg-red-500/10 text-red-400 border-red-500/20' :
                                    hospital.risk_label === 'Medium' ? 'bg-amber-500/10 text-amber-400 border-amber-500/20' :
                                        'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                                }`}>
                                {hospital.risk_label === 'Critical' ? <ShieldAlert size={16} /> : <ShieldCheck size={16} />}
                                {hospital.risk_label} Risk
                            </div>
                        </div>

                        <div className="h-48 mt-4">
                            <ResponsiveContainer width="100%" height="100%">
                                <LineChart
                                    data={[
                                        { name: 'Current', beds: hospital.current_occupancy },
                                        { name: '+2 Hours', beds: hospital.current_occupancy + ((hospital.predicted_occupancy - hospital.current_occupancy) * 0.3) },
                                        { name: '+4 Hours', beds: hospital.current_occupancy + ((hospital.predicted_occupancy - hospital.current_occupancy) * 0.7) },
                                        { name: '+6 Hours', beds: hospital.predicted_occupancy },
                                    ]}
                                    margin={{ top: 5, right: 20, left: -20, bottom: 5 }}
                                >
                                    <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
                                    <XAxis dataKey="name" stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} />
                                    <YAxis stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} domain={[0, hospital.total_beds]} />
                                    <Tooltip
                                        contentStyle={{ backgroundColor: '#1e293b', borderColor: '#334155', borderRadius: '8px' }}
                                        itemStyle={{ color: '#e2e8f0' }}
                                    />
                                    <Line
                                        type="monotone"
                                        dataKey="beds"
                                        stroke={hospital.is_critical ? '#ef4444' : '#3b82f6'}
                                        strokeWidth={3}
                                        dot={{ fill: hospital.is_critical ? '#ef4444' : '#3b82f6', r: 4, strokeWidth: 0 }}
                                        activeDot={{ r: 6 }}
                                    />
                                    {/* Capacity Line */}
                                    <Line
                                        type="step"
                                        dataKey={() => hospital.total_beds}
                                        stroke="#dc2626"
                                        strokeDasharray="5 5"
                                        strokeWidth={1}
                                        dot={false}
                                        name="Max Capacity"
                                    />
                                </LineChart>
                            </ResponsiveContainer>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};

export default OverloadPrediction;
