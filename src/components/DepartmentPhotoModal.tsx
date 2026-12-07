import { useEffect, useState } from 'react';
import { Building2, ChevronLeft, ChevronRight, Compass, Layers, X } from 'lucide-react';
import { getDepartmentPhotos, MASTER_OVERVIEW_PHOTO } from '../data/departmentPhotos';
import { DEPARTMENTS, getDepartmentById, type ZoneId } from '../data/organization';

interface DepartmentPhotoModalProps {
  open: boolean;
  zoneId: ZoneId;
  onClose: () => void;
  onSelectZoneIn3D: (zoneId: ZoneId) => void;
}

export function DepartmentPhotoModal({
  open,
  zoneId,
  onClose,
  onSelectZoneIn3D,
}: DepartmentPhotoModalProps) {
  const [selectedZone, setSelectedZone] = useState<ZoneId>(zoneId);
  const [photoIndex, setPhotoIndex] = useState<number>(0);

  useEffect(() => {
    if (open) {
      setSelectedZone(zoneId);
      setPhotoIndex(0);
    }
  }, [open, zoneId]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const dept = getDepartmentById(selectedZone);
  const zonePhotos = getDepartmentPhotos(selectedZone);
  const gallery =
    selectedZone === 'atrium' ? zonePhotos : [...zonePhotos, MASTER_OVERVIEW_PHOTO];
  const activePhoto = gallery[photoIndex % gallery.length] ?? gallery[0];

  const handleZoneSwitch = (nextZone: ZoneId) => {
    setSelectedZone(nextZone);
    setPhotoIndex(0);
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-6 bg-stone-950/90"
      role="dialog"
      aria-modal="true"
      aria-label={`التصميم الواقعي — ${dept.name}`}
      onClick={onClose}
    >
      <div
        className="w-full max-w-5xl max-h-[92vh] bg-stone-950 border border-stone-800 rounded-2xl shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-stone-800 bg-stone-900/80">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="p-2 rounded-lg bg-amber-600/20 border border-amber-500/40 text-amber-300 shrink-0">
              <Building2 className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-bold text-stone-100 truncate">
                التصميم المعماري الواقعي — {dept.name}
              </h2>
              <p className="text-xs text-stone-400 truncate">
                {dept.locationLabel}
                {dept.deskCount > 0 ? ` · ${dept.deskCount} مكاتب معتمدة` : ''}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                onSelectZoneIn3D(selectedZone);
                onClose();
              }}
              className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-stone-950 font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Compass className="w-3.5 h-3.5" />
              <span>زيارة الجناح بالـ 3D</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق معرض التصميم الواقعي"
              className="p-1.5 rounded-lg text-stone-400 hover:text-stone-100 hover:bg-stone-800 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Department Quick Switcher Strip */}
        <div className="px-4 py-2 border-b border-stone-800 bg-stone-900/50 flex items-center gap-1.5 overflow-x-auto custom-scroll">
          {DEPARTMENTS.map((d) => {
            const isActive = d.id === selectedZone;
            return (
              <button
                key={d.id}
                type="button"
                onClick={() => handleZoneSwitch(d.id)}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 border ${
                  isActive
                    ? 'bg-amber-600 border-amber-500 text-stone-950 font-bold'
                    : 'bg-stone-900 border-stone-800 text-stone-300 hover:border-stone-700 hover:text-stone-100'
                }`}
              >
                {d.name}
              </button>
            );
          })}
        </div>

        {/* Main Image Stage */}
        <div className="relative flex-1 min-h-0 bg-stone-900 flex items-center justify-center overflow-hidden p-3 sm:p-4">
          <img
            src={activePhoto.url}
            alt={activePhoto.label}
            className="max-w-full max-h-[54vh] w-auto h-auto object-contain rounded-xl border border-stone-800 shadow-2xl"
          />

          {gallery.length > 1 && (
            <>
              <button
                type="button"
                aria-label="الصورة السابقة"
                onClick={() =>
                  setPhotoIndex((i) => (i - 1 + gallery.length) % gallery.length)
                }
                className="absolute right-4 top-1/2 -translate-y-1/2 p-2.5 rounded-xl bg-stone-950/90 border border-stone-700 text-stone-100 hover:border-amber-400 cursor-pointer shadow-lg"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
              <button
                type="button"
                aria-label="الصورة التالية"
                onClick={() => setPhotoIndex((i) => (i + 1) % gallery.length)}
                className="absolute left-4 top-1/2 -translate-y-1/2 p-2.5 rounded-xl bg-stone-950/90 border border-stone-700 text-stone-100 hover:border-amber-400 cursor-pointer shadow-lg"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
            </>
          )}
        </div>

        {/* Footer Caption + Thumbnails */}
        <div className="px-4 py-3 border-t border-stone-800 bg-stone-950 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="text-xs font-semibold text-amber-300 flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{activePhoto.label}</span>
            </div>
            <p className="text-[11px] text-stone-400 mt-0.5 line-clamp-1">
              {dept.description}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0 overflow-x-auto">
            {gallery.map((photo, idx) => (
              <button
                key={photo.url}
                type="button"
                onClick={() => setPhotoIndex(idx)}
                className={`relative w-20 h-14 rounded-lg overflow-hidden border-2 transition-colors cursor-pointer shrink-0 ${
                  idx === photoIndex % gallery.length
                    ? 'border-amber-400'
                    : 'border-stone-800 opacity-70 hover:opacity-100'
                }`}
                aria-label={photo.label}
              >
                <img
                  src={photo.url}
                  alt={photo.label}
                  className="w-full h-full object-cover"
                />
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
