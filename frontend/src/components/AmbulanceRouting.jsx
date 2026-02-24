import { useState, useEffect } from 'react';
import { getAmbulanceRoute, getSystemState } from '../api';
import { MapPin, Navigation, Clock, ShieldAlert, ShieldCheck, HelpCircle } from 'lucide-react';

const AmbulanceRouting = () => {
    const [routes, setRoutes] = useState([]);
    const [isActive, setIsActive] = useState(false);
    const [incident, setIncident] = useState({ lat: 40.7300, lng: -73.9800 });
    const [isCalculating, setIsCalculating] = useState(false);

    useEffect(() => {
        const checkState = async () => {
            const res = await getSystemState();
            setIsActive(res.data.is_active);
        };
        checkState();
    }, []);

    const handleCalculate = async () => {
        if (!isActive) {
            alert("Simulation must be active to calculate real-time routes.");
            return;
        }
        setIsCalculating(true);
        try {
            const res = await getAmbulanceRoute(incident);
            setRoutes(res.data);
        } catch (error) {
            console.error(error);
        } finally {
            setIsCalculating(false);
        }
    };

    return (
        <div className="flex flex-col lg:flex-row gap-6 h-[600px]">
            {/* Simulation Map (Simple Grid) */}
            <div className="flex-1 bg-slate-800 rounded-xl border border-slate-700 relative overflow-hidden flex flex-col">
                <div className="p-4 border-b border-slate-700 bg-slate-800/80 backdrop-blur z-10 flex justify-between items-center">
                    <h3 className="font-semibold text-slate-200 flex items-center gap-2"><MapPin size={18} /> Incident Location</h3>
                    <div className="text-sm text-slate-400 flex gap-4">
                        <span>Lat: {incident.lat.toFixed(4)}</span>
                        <span>Lng: {incident.lng.toFixed(4)}</span>
                    </div>
                </div>

                {/* Synthetic Map Grid */}
                <div className="flex-1 relative bg-[#0f172a] p-8">
                    {/* Grid lines */}
                    <div className="absolute inset-0 bg-[linear-gradient(to_right,#1e293b_1px,transparent_1px),linear-gradient(to_bottom,#1e293b_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_60%_at_50%_50%,#000_70%,transparent_100%)]"></div>

                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                        {/* Radar ping effect */}
                        <div className="w-64 h-64 border border-blue-500/10 rounded-full animate-[ping_4s_cubic-bezier(0,0,0.2,1)_infinite]"></div>
                        <div className="absolute w-48 h-48 border border-blue-500/20 rounded-full animate-[ping_3s_cubic-bezier(0,0,0.2,1)_infinite]"></div>
                    </div>

                    {!isActive && (
                        <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm z-20 flex items-center justify-center">
                            <div className="text-center p-6 bg-slate-800 rounded-xl border border-slate-700 max-w-sm">
                                <Navigation className="w-12 h-12 text-slate-500 mx-auto mb-4" />
                                <h3 className="text-lg font-medium text-slate-300">Routing Offline</h3>
                                <p className="text-sm text-slate-500 mt-2">Activate the simulation to enable real-time tracking and hospital availability data.</p>
                            </div>
                        </div>
                    )}

                    {/* Draggable Incident Pin (Simulated by clicking) */}
                    <div className="relative w-full h-full cursor-crosshair"
                        onClick={(e) => {
                            const rect = e.target.getBoundingClientRect();
                            const x = e.clientX - rect.left;
                            const y = e.clientY - rect.top;
                            // Map pixel coordinates roughly back to lat/lng for visual effect
                            setIncident({
                                lat: 40.7 + (y / rect.height) * 0.1,
                                lng: -74.0 + (x / rect.width) * 0.1
                            });
                        }}>
                        <div
                            className="absolute w-6 h-6 -ml-3 -mt-6 text-rose-500 drop-shadow-[0_0_10px_rgba(244,63,94,0.8)] pointer-events-none transition-all duration-300"
                            style={{
                                top: `${((incident.lat - 40.7) / 0.1) * 100}%`,
                                left: `${((incident.lng + 74.0) / 0.1) * 100}%`
                            }}
                        >
                            <MapPin size={24} className="fill-rose-500/20" />
                        </div>

                        {/* Render Hospitals blindly around the grid */}
                        {[
                            { id: 1, lat: 40.7128, lng: -74.0060 },
                            { id: 2, lat: 40.7282, lng: -73.9942 },
                            { id: 3, lat: 40.7484, lng: -73.9857 },
                            { id: 4, lat: 40.7306, lng: -73.9352 },
                            { id: 5, lat: 40.7600, lng: -73.9800 }
                        ].map(h => (
                            <div key={h.id}
                                className="absolute w-4 h-4 bg-emerald-500 rounded-sm outline outline-2 outline-emerald-900 shadow-[0_0_10px_rgba(16,185,129,0.5)] pointer-events-none"
                                style={{
                                    top: `${((h.lat - 40.7) / 0.1) * 100}%`,
                                    left: `${((h.lng + 74.0) / 0.1) * 100}%`
                                }}
                            >
                                <div className="text-[10px] absolute top-5 -left-4 text-emerald-400 font-mono w-20">H-{h.id}</div>
                            </div>
                        ))}
                    </div>
                </div>

                <div className="p-4 border-t border-slate-700 bg-slate-800/80">
                    <button
                        onClick={handleCalculate}
                        disabled={isCalculating || !isActive}
                        className="w-full bg-blue-600 hover:bg-blue-500 disabled:bg-slate-700 disabled:text-slate-500 text-white font-medium py-3 rounded-lg transition-colors flex items-center justify-center gap-2"
                    >
                        {isCalculating ? <span className="animate-pulse">Calculating optimal vector...</span> : <><Navigation size={18} /> Calculate Smart Route</>}
                    </button>
                </div>
            </div>

            {/* Recommended Routes */}
            <div className="lg:w-96 bg-slate-800 rounded-xl border border-slate-700 flex flex-col overflow-hidden">
                <div className="p-4 border-b border-slate-700 bg-slate-900/50">
                    <h3 className="font-semibold text-slate-200">AI Route Recommendations</h3>
                    <p className="text-xs text-slate-500 mt-1">Optimized by ETA + Hospital Capacity Risk</p>
                </div>

                <div className="flex-1 overflow-y-auto p-4 space-y-3">
                    {!routes.length && !isCalculating && (
                        <div className="flex flex-col items-center justify-center h-full text-slate-500 gap-3 text-center">
                            <HelpCircle size={48} className="text-slate-700" />
                            <p>Click on the map grid to set the incident location, then calculate.</p>
                        </div>
                    )}

                    {routes.map((route, i) => (
                        <div
                            key={route.hospital_id}
                            className={`p-4 rounded-xl border relative overflow-hidden transition-all ${route.is_recommended
                                    ? 'bg-blue-900/20 border-blue-500/50 shadow-[0_0_15px_rgba(59,130,246,0.15)] ring-1 ring-blue-500'
                                    : 'bg-slate-900/50 border-slate-700/50 opacity-70 hover:opacity-100'
                                }`}
                        >
                            {route.is_recommended && (
                                <div className="absolute top-0 right-0 bg-blue-600 text-[10px] font-bold px-2 py-0.5 rounded-bl-lg uppercase tracking-wider">
                                    Optimal
                                </div>
                            )}
                            <h4 className="font-bold text-slate-200 mb-3">{route.name}</h4>

                            <div className="grid grid-cols-2 gap-4 text-sm">
                                <div>
                                    <span className="text-slate-500 block text-xs">Distance / ETA</span>
                                    <div className="font-mono text-emerald-400 flex items-center gap-1">
                                        <Clock size={14} /> {route.travel_time_min} min
                                    </div>
                                    <div className="text-xs text-slate-400">{route.distance_km} km</div>
                                </div>

                                <div>
                                    <span className="text-slate-500 block text-xs">AI Penalty Score</span>
                                    <div className={`font-mono flex items-center gap-1 ${route.score > 50 ? 'text-red-400' : 'text-amber-400'
                                        }`}>
                                        {route.score > 50 ? <ShieldAlert size={14} /> : <ShieldCheck size={14} />}
                                        {route.score.toFixed(1)}
                                    </div>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};

export default AmbulanceRouting;
