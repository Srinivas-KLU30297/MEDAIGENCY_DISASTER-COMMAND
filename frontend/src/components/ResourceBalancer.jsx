import { useState, useEffect } from 'react';
import { getResourceBalancer, getSystemState } from '../api';
import { Droplets, Wind, ArrowRightLeft, AlertTriangle, CheckCircle, Clock } from 'lucide-react';

const statusColors = {
    'Critical': 'text-rose-400 bg-rose-500/10 border-rose-500/30',
    'Low': 'text-amber-400 bg-amber-500/10 border-amber-500/30',
    'OK': 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30',
};

const StatusBadge = ({ status }) => (
    <span className={`px-2 py-0.5 rounded text-xs font-bold border ${statusColors[status] || ''}`}>
        {status === 'Critical' ? <AlertTriangle className="inline w-3 h-3 mr-1" /> : <CheckCircle className="inline w-3 h-3 mr-1" />}
        {status}
    </span>
);

const ResourceBar = ({ pct, color }) => (
    <div className="w-full bg-slate-700 rounded-full h-2 mt-1">
        <div
            className={`h-2 rounded-full transition-all duration-700 ${color}`}
            style={{ width: `${Math.min(pct, 100)}%` }}
        />
    </div>
);

const ResourceBalancer = () => {
    const [data, setData] = useState({ hospitals: [], transfer_orders: [] });
    const [isActive, setIsActive] = useState(false);

    const fetchData = async () => {
        try {
            const [stateRes, balancerRes] = await Promise.all([
                getSystemState(),
                getResourceBalancer()
            ]);
            setIsActive(stateRes.data.is_active);
            setData(balancerRes.data);
        } catch (err) {
            console.error('Resource Balancer error:', err);
        }
    };

    useEffect(() => {
        fetchData();
        const interval = setInterval(fetchData, 3000);
        return () => clearInterval(interval);
    }, []);

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="bg-slate-800 p-4 border border-slate-700 rounded-xl flex items-center gap-4">
                <div className="p-3 bg-cyan-500/20 rounded-lg text-cyan-400">
                    <ArrowRightLeft size={24} />
                </div>
                <div>
                    <h3 className="font-semibold text-slate-200">AI Supply Chain Logistics</h3>
                    <p className="text-sm text-slate-400">
                        Automatically redistributes O-Negative Blood and Oxygen across hospitals to prevent critical stock-outs.
                        {isActive
                            ? <span className="ml-2 text-emerald-400 font-semibold">● LIVE</span>
                            : <span className="ml-2 text-slate-500 font-semibold">● Start simulation to enable</span>}
                    </p>
                </div>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                {/* Hospital Resource Cards */}
                <div className="space-y-4">
                    <h3 className="text-slate-300 font-semibold text-sm uppercase tracking-wider">Hospital Inventories</h3>
                    {data.hospitals.map(h => (
                        <div
                            key={h.id}
                            className={`bg-slate-800 p-5 rounded-xl border transition-all ${h.status === 'Critical' ? 'border-rose-500/40 shadow-[0_0_12px_rgba(244,63,94,0.1)]' : 'border-slate-700'}`}
                        >
                            <div className="flex justify-between items-center mb-4">
                                <h4 className="font-semibold text-slate-200">{h.name}</h4>
                                <StatusBadge status={h.status} />
                            </div>

                            {/* Blood */}
                            <div className="mb-3">
                                <div className="flex items-center justify-between text-sm">
                                    <span className="text-slate-400 flex items-center gap-1.5">
                                        <Droplets size={14} className="text-rose-400" /> O-Neg Blood
                                    </span>
                                    <span className={`font-mono font-bold ${h.blood_pct < 20 ? 'text-rose-400' : h.blood_pct < 50 ? 'text-amber-400' : 'text-emerald-400'}`}>
                                        {h.blood_inventory} / {h.blood_capacity} units ({h.blood_pct}%)
                                    </span>
                                </div>
                                <ResourceBar
                                    pct={h.blood_pct}
                                    color={h.blood_pct < 20 ? 'bg-rose-500' : h.blood_pct < 50 ? 'bg-amber-500' : 'bg-emerald-500'}
                                />
                            </div>

                            {/* Oxygen */}
                            <div>
                                <div className="flex items-center justify-between text-sm">
                                    <span className="text-slate-400 flex items-center gap-1.5">
                                        <Wind size={14} className="text-sky-400" /> Oxygen Tanks
                                    </span>
                                    <span className={`font-mono font-bold ${h.oxygen_pct > 90 ? 'text-rose-400' : h.oxygen_pct > 70 ? 'text-amber-400' : 'text-sky-400'}`}>
                                        {h.oxygen_usage} / {h.oxygen_capacity} ({h.oxygen_pct}%)
                                    </span>
                                </div>
                                <ResourceBar
                                    pct={h.oxygen_pct}
                                    color={h.oxygen_pct > 90 ? 'bg-rose-500' : h.oxygen_pct > 70 ? 'bg-amber-500' : 'bg-sky-500'}
                                />
                            </div>
                        </div>
                    ))}
                </div>

                {/* Transfer Order Log */}
                <div className="space-y-4">
                    <h3 className="text-slate-300 font-semibold text-sm uppercase tracking-wider">
                        Auto-Dispatch Transfer Log
                    </h3>
                    {data.transfer_orders.length === 0 ? (
                        <div className="bg-slate-800 border border-slate-700 rounded-xl p-8 flex flex-col items-center justify-center text-center min-h-[200px]">
                            <ArrowRightLeft className="w-10 h-10 text-slate-600 mb-3" />
                            <p className="text-slate-400">No transfers dispatched yet.</p>
                            <p className="text-slate-500 text-sm mt-1">Start simulation and the AI will auto-balance blood supplies when deficits are detected.</p>
                        </div>
                    ) : (
                        <div className="space-y-2 max-h-[600px] overflow-y-auto pr-1">
                            {data.transfer_orders.map((order, i) => (
                                <div key={i} className="bg-slate-800 border border-slate-700 rounded-xl p-4 flex items-center gap-3">
                                    <div className="p-2 bg-rose-500/10 rounded-lg text-rose-400 flex-shrink-0">
                                        <Droplets size={16} />
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <div className="text-sm font-medium text-slate-200 truncate">
                                            <span className="text-rose-400">{order.from}</span>
                                            <ArrowRightLeft className="inline w-3 h-3 mx-1.5 text-slate-500" />
                                            <span className="text-emerald-400">{order.to}</span>
                                        </div>
                                        <div className="text-xs text-slate-500 mt-0.5">
                                            {order.resource_type} • <span className="font-semibold text-slate-400">{order.amount} units</span>
                                        </div>
                                    </div>
                                    <div className="flex flex-col items-end flex-shrink-0">
                                        <span className="text-xs text-emerald-400 font-semibold bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">{order.status}</span>
                                        <span className="text-xs text-slate-500 mt-1 flex items-center gap-1"><Clock size={10} />{order.timestamp}</span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default ResourceBalancer;
