import { useState, useEffect, useRef } from 'react';
import { getAgencyStatusFeed } from '../api';
import { Radio, Copy, Check, RefreshCw, Building2, Truck, Activity } from 'lucide-react';

const AgencyApiFeed = () => {
    const [feed, setFeed] = useState(null);
    const [copied, setCopied] = useState(false);
    const [lastUpdated, setLastUpdated] = useState(null);
    const [loading, setLoading] = useState(true);
    const intervalRef = useRef(null);

    const fetchFeed = async () => {
        try {
            const res = await getAgencyStatusFeed();
            setFeed(res.data);
            setLastUpdated(new Date().toLocaleTimeString());
        } catch (err) {
            console.error('Agency API error:', err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchFeed();
        intervalRef.current = setInterval(fetchFeed, 4000);
        return () => clearInterval(intervalRef.current);
    }, []);

    const handleCopy = () => {
        navigator.clipboard.writeText(JSON.stringify(feed, null, 2));
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    const active = feed?.disaster_status?.active;

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="bg-slate-800 p-4 border border-slate-700 rounded-xl flex items-center gap-4">
                <div className="p-3 bg-purple-500/20 rounded-lg text-purple-400">
                    <Radio size={24} />
                </div>
                <div className="flex-1">
                    <h3 className="font-semibold text-slate-200">Multi-Agency Dispatch Feed</h3>
                    <p className="text-sm text-slate-400">
                        Standardized JSON data feed for inter-agency integration (Police, Fire, WHO, Red Cross).
                        {lastUpdated && <span className="ml-2 text-slate-500">Last sync: {lastUpdated}</span>}
                    </p>
                </div>
                <button
                    onClick={fetchFeed}
                    className="flex items-center gap-2 text-sm text-slate-400 hover:text-slate-200 border border-slate-600 hover:border-slate-400 px-3 py-1.5 rounded-lg transition-all"
                >
                    <RefreshCw size={14} />Refresh
                </button>
            </div>

            {/* Summary Cards */}
            {feed && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {/* Disaster Status */}
                    <div className={`bg-slate-800 p-4 rounded-xl border ${active ? 'border-rose-500/40' : 'border-slate-700'}`}>
                        <div className="flex items-center gap-2 mb-3">
                            <Activity size={16} className={active ? 'text-rose-400' : 'text-slate-500'} />
                            <span className="text-sm font-semibold text-slate-300">Disaster Status</span>
                        </div>
                        <div className={`text-2xl font-bold mb-1 ${active ? 'text-rose-400' : 'text-slate-400'}`}>
                            {active ? feed.disaster_status.scenario : 'STANDBY'}
                        </div>
                        <div className="text-xs text-slate-500">
                            Severity: {feed.disaster_status.severity_level} |
                            Alerts: <span className="text-amber-400 font-bold">{feed.disaster_status.active_alerts}</span>
                        </div>
                        <div className="text-xs text-slate-500 mt-1">
                            Incoming: <span className="text-sky-400 font-bold">{feed.disaster_status.incoming_patients_per_min} pts/min</span>
                        </div>
                    </div>
                    {/* Hospital Network */}
                    <div className="bg-slate-800 p-4 rounded-xl border border-slate-700">
                        <div className="flex items-center gap-2 mb-3">
                            <Building2 size={16} className="text-blue-400" />
                            <span className="text-sm font-semibold text-slate-300">Hospital Network</span>
                        </div>
                        <div className="text-2xl font-bold text-blue-400 mb-1">{feed.hospital_network.occupancy_pct}%</div>
                        <div className="text-xs text-slate-500">
                            {feed.hospital_network.beds_occupied} / {feed.hospital_network.total_beds} beds occupied
                        </div>
                        {feed.hospital_network.critical_facilities.length > 0 && (
                            <div className="text-xs text-rose-400 mt-1 font-semibold">
                                ⚠ Critical: {feed.hospital_network.critical_facilities.join(', ')}
                            </div>
                        )}
                    </div>
                    {/* Supply Chain */}
                    <div className="bg-slate-800 p-4 rounded-xl border border-slate-700">
                        <div className="flex items-center gap-2 mb-3">
                            <Truck size={16} className="text-cyan-400" />
                            <span className="text-sm font-semibold text-slate-300">Supply Chain</span>
                        </div>
                        <div className="text-2xl font-bold text-cyan-400 mb-1">{feed.supply_chain.pending_transfers}</div>
                        <div className="text-xs text-slate-500">Active resource transfers</div>
                        <div className="text-xs text-slate-500 mt-1">
                            Bio-risk zones: <span className="text-amber-400 font-bold">{feed.bio_surveillance.active_risk_zones}</span> / {feed.bio_surveillance.monitored_sectors} sectors
                        </div>
                    </div>
                </div>
            )}

            {/* Raw JSON Feed */}
            <div className="bg-slate-900 border border-slate-700 rounded-xl overflow-hidden">
                <div className="flex items-center justify-between px-4 py-3 border-b border-slate-700 bg-slate-800">
                    <div className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-full bg-rose-500" />
                        <div className="w-3 h-3 rounded-full bg-amber-500" />
                        <div className="w-3 h-3 rounded-full bg-emerald-500" />
                        <span className="ml-2 text-xs text-slate-400 font-mono">GET /api/agency/status-feed
                            <span className="ml-2 text-emerald-400">200 OK</span>
                        </span>
                    </div>
                    <button
                        onClick={handleCopy}
                        className="flex items-center gap-1.5 text-xs text-slate-400 hover:text-white border border-slate-600 hover:border-slate-400 px-3 py-1 rounded-lg transition-all"
                    >
                        {copied ? <Check size={12} className="text-emerald-400" /> : <Copy size={12} />}
                        {copied ? 'Copied!' : 'Copy JSON'}
                    </button>
                </div>
                <div className="p-4 overflow-auto max-h-[500px]">
                    {loading ? (
                        <div className="text-slate-500 font-mono text-sm animate-pulse">Connecting to feed...</div>
                    ) : (
                        <pre className="text-sm font-mono text-slate-300 leading-relaxed whitespace-pre-wrap">
                            {JSON.stringify(feed, null, 2)
                                .split('\n')
                                .map((line, i) => {
                                    let color = 'text-slate-300';
                                    if (line.includes(':')) {
                                        const key = line.split(':')[0].trim().replace(/"/g, '');
                                        if (['feed_version', 'agency_id', 'timestamp'].includes(key)) color = 'text-purple-300';
                                        else if (['active', 'scenario', 'severity_level'].includes(key)) color = active ? 'text-rose-300' : 'text-slate-300';
                                        else if (['occupancy_pct', 'beds_occupied', 'total_beds', 'total_hospitals'].includes(key)) color = 'text-blue-300';
                                        else if (['pending_transfers'].includes(key)) color = 'text-cyan-300';
                                        else if (['active_risk_zones'].includes(key)) color = 'text-amber-300';
                                    }
                                    return <span key={i} className={color}>{line}{'\n'}</span>;
                                })}
                        </pre>
                    )}
                </div>
            </div>
        </div>
    );
};

export default AgencyApiFeed;
