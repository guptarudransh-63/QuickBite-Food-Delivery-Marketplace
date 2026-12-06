import React, { useEffect, useRef } from 'react';
import L from 'leaflet';

export const MapView = ({
  restaurantCoords = [-73.9934, 40.7492],
  dropoffCoords = [-73.9857, 40.7484],
  driverCoords = null,
  restaurantName = 'Restaurant',
  dropoffAddress = 'Delivery Location',
  className = 'h-72'
}) => {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);

  useEffect(() => {
    if (!mapContainerRef.current) return;

    // Destroy existing map if any
    if (mapInstanceRef.current) {
      mapInstanceRef.current.remove();
      mapInstanceRef.current = null;
    }

    // Default center between restaurant and customer
    const restLat = restaurantCoords[1] || 40.7492;
    const restLng = restaurantCoords[0] || -73.9934;
    const dropLat = dropoffCoords[1] || 40.7484;
    const dropLng = dropoffCoords[0] || -73.9857;

    const midLat = (restLat + dropLat) / 2;
    const midLng = (restLng + dropLng) / 2;

    const map = L.map(mapContainerRef.current, {
      center: [midLat, midLng],
      zoom: 14,
      zoomControl: false
    });

    // Clean OpenStreetMap tiles
    L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
      attribution: '&copy; CartoDB & OpenStreetMap contributors',
      maxZoom: 19
    }).addTo(map);

    // Custom Icons using HTML/CSS
    const restIcon = L.divIcon({
      html: `
        <div style="background-color: #ea580c; width: 34px; height: 34px; border-radius: 50%; display: flex; align-items: center; justify-content: center; color: white; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.3); border: 2px solid white; font-size: 16px;">
          🍔
        </div>
      `,
      className: 'custom-rest-pin',
      iconSize: [34, 34],
      iconAnchor: [17, 17]
    });

    const dropoffIcon = L.divIcon({
      html: `
        <div style="background-color: #0f172a; width: 34px; height: 34px; border-radius: 50%; display: flex; align-items: center; justify-content: center; color: white; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.3); border: 2px solid white; font-size: 16px;">
          📍
        </div>
      `,
      className: 'custom-drop-pin',
      iconSize: [34, 34],
      iconAnchor: [17, 17]
    });

    const driverIcon = L.divIcon({
      html: `
        <div style="background-color: #8b5cf6; width: 34px; height: 34px; border-radius: 50%; display: flex; align-items: center; justify-content: center; color: white; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.3); border: 2px solid white; font-size: 16px;">
          🚴
        </div>
      `,
      className: 'custom-driver-pin',
      iconSize: [34, 34],
      iconAnchor: [17, 17]
    });

    // Add Markers
    const restMarker = L.marker([restLat, restLng], { icon: restIcon })
      .addTo(map)
      .bindPopup(`<b>${restaurantName}</b><br><span style="font-size:11px;">Pickup Location</span>`);

    const dropMarker = L.marker([dropLat, dropLng], { icon: dropIcon })
      .addTo(map)
      .bindPopup(`<b>${dropoffAddress}</b><br><span style="font-size:11px;">Dropoff Location</span>`);

    const points = [[restLat, restLng]];

    if (driverCoords && Array.isArray(driverCoords) && driverCoords.length === 2) {
      const driverLat = driverCoords[1];
      const driverLng = driverCoords[0];
      L.marker([driverLat, driverLng], { icon: driverIcon })
        .addTo(map)
        .bindPopup(`<b>Courier En Route</b>`);
      points.push([driverLat, driverLng]);
    }

    points.push([dropLat, dropLng]);

    // Draw route line
    const routeLine = L.polyline(points, {
      color: '#ea580c',
      weight: 4,
      dashArray: '8, 8',
      opacity: 0.85
    }).addTo(map);

    // Fit bounds to show both pins
    const group = L.featureGroup([restMarker, dropMarker]);
    map.fitBounds(group.getBounds().pad(0.3));

    mapInstanceRef.current = map;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
    };
  }, [restaurantCoords, dropoffCoords, driverCoords, restaurantName, dropoffAddress]);

  return (
    <div className={`w-full rounded-2xl overflow-hidden border border-slate-200 shadow-sm relative ${className}`}>
      <div ref={mapContainerRef} className="w-full h-full" />
    </div>
  );
};
