import React from 'react';

interface MapPanelProps {
  query: string;
  location: { latitude: number; longitude: number } | null;
  onBackHome?: () => void;
  businessCount?: number;
  onLocationRequest?: () => void;
}

const MapPanel: React.FC<MapPanelProps> = ({ 
  query, 
  location
}) => {
  const searchParam = query 
    ? encodeURIComponent(query) 
    : (location ? `${location.latitude},${location.longitude}` : 'Bangalore, India');
    
  const embedUrl = `https://maps.google.com/maps?q=${searchParam}&t=m&z=13&ie=UTF8&iwloc=&output=embed`;
  const mapsExternalUrl = `https://www.google.com/maps/search/?api=1&query=${searchParam}`;

  return (
    <div className="relative w-full h-full bg-slate-100 overflow-hidden group select-none">
      {/* Map Iframe - 100% properly sized with original camera controls fully visible */}
      <iframe
        title="Google Map View"
        width="100%"
        height="100%"
        src={embedUrl}
        allowFullScreen
        loading="lazy"
        className="w-full h-full border-0"
      ></iframe>
    </div>
  );
};

export default MapPanel;
