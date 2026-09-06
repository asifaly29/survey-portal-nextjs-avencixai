'use client';

import React, { useEffect, useState } from 'react';
import 'leaflet/dist/leaflet.css';
import { LoadingState } from '@/components/ui';

interface ResponsePoint {
  _id: string;
  lat: number;
  lng: number;
  submittedBy?: { name: string; email: string };
  submittedAt: string;
  campaignName?: string;
  category?: string;
  surveyTemplateId?: { title: string };
  surveyTemplateVersion?: number;
}

interface LocationMapProps {
  points: ResponsePoint[];
  onMarkerClick?: (responseId: string) => void;
}

export const LocationMap: React.FC<LocationMapProps> = ({ points, onMarkerClick }) => {
  const [isClient, setIsClient] = useState(false);
  const [L, setL] = useState<any>(null);

  useEffect(() => {
    setIsClient(true);
    import('leaflet').then((leaflet) => {
      // Fix default marker icon assets in Leaflet with bundlers
      delete (leaflet.Icon.Default.prototype as any)._getIconUrl;
      leaflet.Icon.Default.mergeOptions({
        iconRetinaUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon-2x.png',
        iconUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon.png',
        shadowUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-shadow.png',
      });
      setL(leaflet);
    });
  }, []);

  const createCategoryIcon = (leaflet: any, category?: string) => {
    const cat = (category || '').toLowerCase();
    const iconSize = 28;
    const halfSize = iconSize / 2;

    // 1. Storefront / Retail / Shop / Mobile Tech
    if (cat.includes('shop') || cat.includes('retail') || cat.includes('store') || cat.includes('mobile') || cat.includes('tech')) {
      const svgHtml = `
        <div style="background-color: #0284c7; width: ${iconSize}px; height: ${iconSize}px; border-radius: 50%; display: flex; align-items: center; justify-content: center; border: 2px solid #ffffff; box-shadow: 0 2px 4px rgba(0,0,0,0.3); cursor: pointer;">
          <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <path d="m2 7 4.41-4.41A2 2 0 0 1 7.83 2h8.34a2 2 0 0 1 1.42.59L22 7"/>
            <path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/>
            <path d="M15 22v-4a2 2 0 0 0-2-2h-2a2 2 0 0 0-2 2v4"/>
            <path d="M2 7h20"/>
          </svg>
        </div>
      `;
      return leaflet.divIcon({
        html: svgHtml,
        className: 'custom-leaflet-category-icon',
        iconSize: [iconSize, iconSize],
        iconAnchor: [halfSize, halfSize],
        popupAnchor: [0, -halfSize - 5],
      });
    }

    // 2. Dental / Medical / Doctor / Clinic
    if (cat.includes('dental') || cat.includes('clinic') || cat.includes('doctor') || cat.includes('medical') || cat.includes('health')) {
      const svgHtml = `
        <div style="background-color: #059669; width: ${iconSize}px; height: ${iconSize}px; border-radius: 50%; display: flex; align-items: center; justify-content: center; border: 2px solid #ffffff; box-shadow: 0 2px 4px rgba(0,0,0,0.3); cursor: pointer;">
          <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <path d="M12 6v12"/>
            <path d="M6 12h12"/>
          </svg>
        </div>
      `;
      return leaflet.divIcon({
        html: svgHtml,
        className: 'custom-leaflet-category-icon',
        iconSize: [iconSize, iconSize],
        iconAnchor: [halfSize, halfSize],
        popupAnchor: [0, -halfSize - 5],
      });
    }

    // 3. Automotive / Car Showroom / Vehicle
    if (cat.includes('car') || cat.includes('auto') || cat.includes('showroom') || cat.includes('vehicle') || cat.includes('motor')) {
      const svgHtml = `
        <div style="background-color: #d97706; width: ${iconSize}px; height: ${iconSize}px; border-radius: 50%; display: flex; align-items: center; justify-content: center; border: 2px solid #ffffff; box-shadow: 0 2px 4px rgba(0,0,0,0.3); cursor: pointer;">
          <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.5 2.8C1.4 11.2 1 12 1 13v3c0 .6.4 1 1 1h2"/>
            <circle cx="7" cy="17" r="2"/>
            <circle cx="17" cy="17" r="2"/>
          </svg>
        </div>
      `;
      return leaflet.divIcon({
        html: svgHtml,
        className: 'custom-leaflet-category-icon',
        iconSize: [iconSize, iconSize],
        iconAnchor: [halfSize, halfSize],
        popupAnchor: [0, -halfSize - 5],
      });
    }

    // Generic Default Fallback Pin Icon
    const defaultSvgHtml = `
      <div style="background-color: #475569; width: ${iconSize}px; height: ${iconSize}px; border-radius: 50%; display: flex; align-items: center; justify-content: center; border: 2px solid #ffffff; box-shadow: 0 2px 4px rgba(0,0,0,0.3); cursor: pointer;">
        <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
          <path d="M20 10c0 6-8 12-8 12s-8-6-8-10a8 8 0 0 1 16 0Z"/>
          <circle cx="12" cy="10" r="3"/>
        </svg>
      </div>
    `;
    return leaflet.divIcon({
      html: defaultSvgHtml,
      className: 'custom-leaflet-category-icon',
      iconSize: [iconSize, iconSize],
      iconAnchor: [halfSize, halfSize],
      popupAnchor: [0, -halfSize - 5],
    });
  };

  useEffect(() => {
    if (!isClient || !L) return;

    const mapContainer = document.getElementById('leaflet-map');
    if (!mapContainer) return;

    // Check if map instance already initialized on container
    if ((mapContainer as any)._leaflet_id) {
      return;
    }

    // Default map center: Gilgit City, Pakistan [35.9211, 74.3144], zoom level 12
    const gilgitCityCenter: [number, number] = [35.9211, 74.3144];

    const map = L.map('leaflet-map').setView(gilgitCityCenter, 12);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(map);

    const validPoints = points.filter(
      (point) => Number.isFinite(point.lat) && Number.isFinite(point.lng)
    );

    validPoints.forEach((p) => {
        const icon = createCategoryIcon(L, p.category);
        const marker = L.marker([p.lat, p.lng], { icon }).addTo(map);
        const popupContent = `
          <div style="font-family: sans-serif; padding: 8px; min-width: 200px;">
            <strong style="color: #0284c7; font-size: 14px;">${p.campaignName || 'Survey Submission'}</strong><br/>
            <span style="font-size: 11px; color: #64748b; font-weight: 600;">Category: ${p.category || 'general'}</span><br/>
            <span style="font-size: 12px; color: #475569;">Agent: ${p.submittedBy?.name || 'Deleted Agent'}</span><br/>
            <span style="font-size: 11px; color: #94a3b8;">${new Date(p.submittedAt).toLocaleString()}</span>
            <div style="margin-top: 10px; display: flex; gap: 6px;">
              <button id="fullDetailsBtn-${p._id}" style="padding: 6px 12px; background-color: #0284c7; color: white; border: none; border-radius: 4px; font-size: 12px; font-weight: 600; cursor: pointer;">Full Details</button>
            </div>
          </div>
        `;
        const popup = L.popup().setContent(popupContent);
        marker.bindPopup(popup);

        // Add event listener to the popup
        marker.on('popupopen', () => {
          const btn = document.getElementById(`fullDetailsBtn-${p._id}`);
          if (btn) {
            btn.addEventListener('click', () => {
              if (onMarkerClick) {
                onMarkerClick(p._id);
              }
            });
          }
        });
    });

    if (validPoints.length > 0) {
      map.fitBounds(
        validPoints.map((point) => [point.lat, point.lng] as [number, number]),
        { padding: [32, 32], maxZoom: 15 }
      );
    }

    return () => {
      map.remove();
    };
  }, [isClient, L, points]);

  if (!isClient || !L) {
    return <LoadingState minHeight="min-h-[400px]" label="Loading map..." />;
  }

  return (
    <div className="relative w-full h-96 rounded-xl overflow-hidden border border-slate-200 shadow-sm z-0">
      <div id="leaflet-map" className="w-full h-full" />
    </div>
  );
};

export default LocationMap;
