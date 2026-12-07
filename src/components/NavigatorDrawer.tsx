import { useMemo, useState } from 'react';
import { Building2, Images, MapPin, Search, Users, X } from 'lucide-react';
import { getDepartmentPhotos, MASTER_OVERVIEW_PHOTO } from '../data/departmentPhotos';
import {
  DEPARTMENTS,
  EMPLOYEES,
  getDepartmentById,
  getEmployeesByDepartment,
  type EmployeeSpec,
  type ZoneId,
} from '../data/organization';

interface NavigatorDrawerProps {
  open: boolean;
  initialTab: 'departments' | 'employees' | 'floorplan';
  activeZoneId: ZoneId;
  onClose: () => void;
  onSelectZone: (zoneId: ZoneId) => void;
  onSelectEmployee: (employee: EmployeeSpec) => void;
  onOpenPhoto: (zoneId: ZoneId) => void;
}

export function NavigatorDrawer({
  open,
  initialTab,
  activeZoneId,
  onClose,
  onSelectZone,
  onSelectEmployee,
  onOpenPhoto,
}: NavigatorDrawerProps) {
  const [tab, setTab] = useState<'departments' | 'employees' | 'floorplan'>(initialTab);
  const [searchQuery, setSearchQuery] = useState('');
  const [deptFilter, setDeptFilter] = useState<ZoneId | 'all'>('all');

  // Sync tab when drawer opens with a specific requested tab
  const [prevOpen, setPrevOpen] = useState(open);
  const [prevInitTab, setPrevInitTab] = useState(initialTab);
  if (open !== prevOpen || initialTab !== prevInitTab) {
    setPrevOpen(open);
    setPrevInitTab(initialTab);
    if (open) {
      setTab(initialTab);
    }
  }

  const filteredEmployees = useMemo(() => {
    const q = searchQuery.trim();
    return EMPLOYEES.filter((emp) => {
      if (deptFilter !== 'all' && emp.departmentId !== deptFilter) return false;
      if (!q) return true;
      const deptName = getDepartmentById(emp.departmentId).name;
      return emp.firstName.includes(q) || emp.title.includes(q) || deptName.includes(q);
    });
  }, [searchQuery, deptFilter]);

  if (!open) return null;

  return (
    <aside
      className="fixed top-16 bottom-24 right-4 z-30 w-[min(430px,calc(100vw-2rem))] bg-stone-950/96 border border-stone-800 rounded-xl shadow-2xl flex flex-col overflow-hidden"
      aria-label="دليل المبنى والإدارات والموظفين"
    >
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-stone-800">
        <h2 className="text-sm font-bold text-stone-100">دليل منظومة التحصيل الرقمي</h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="إغلاق الدليل"
          className="p-1.5 rounded-lg text-stone-400 hover:text-stone-100 hover:bg-stone-800 transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Segmented Tabs */}
      <div className="grid grid-cols-3 gap-1 p-2 bg-stone-900/70 border-b border-stone-800">
        <button
          type="button"
          onClick={() => setTab('departments')}
          className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
            tab === 'departments'
              ? 'bg-amber-600 text-stone-950 font-semibold'
              : 'text-stone-300 hover:bg-stone-800'
          }`}
        >
          <Building2 className="w-3.5 h-3.5" />
          <span>الإدارات والمرافق</span>
        </button>
        <button
          type="button"
          onClick={() => setTab('employees')}
          className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
            tab === 'employees'
              ? 'bg-amber-600 text-stone-950 font-semibold'
              : 'text-stone-300 hover:bg-stone-800'
          }`}
        >
          <Users className="w-3.5 h-3.5" />
          <span>الموظفون (34)</span>
        </button>
        <button
          type="button"
          onClick={() => setTab('floorplan')}
          className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
            tab === 'floorplan'
              ? 'bg-amber-600 text-stone-950 font-semibold'
              : 'text-stone-300 hover:bg-stone-800'
          }`}
        >
          <MapPin className="w-3.5 h-3.5" />
          <span>المخطط</span>
        </button>
      </div>

      {/* Content Area */}
      <div className="flex-1 overflow-y-auto custom-scroll p-3 space-y-2.5">
        {tab === 'departments' && (
          <div className="space-y-2">
            {DEPARTMENTS.map((dept) => {
              const isActive = dept.id === activeZoneId;
              const staff = getEmployeesByDepartment(dept.id);
              const thumb = getDepartmentPhotos(dept.id)[0];
              return (
                <div
                  key={dept.id}
                  className={`rounded-lg border transition-colors overflow-hidden ${
                    isActive
                      ? 'bg-stone-800/95 border-amber-500/70'
                      : 'bg-stone-900/75 border-stone-800 hover:border-stone-700'
                  }`}
                >
                  <div className="flex items-stretch gap-2.5 p-2.5">
                    <button
                      type="button"
                      onClick={() => onOpenPhoto(dept.id)}
                      aria-label={`معاينة الصورة المعمارية — ${dept.name}`}
                      className="relative w-20 h-14 rounded-md overflow-hidden border border-stone-700 shrink-0 cursor-pointer group"
                    >
                      <img
                        src={thumb.url}
                        alt={thumb.label}
                        className="w-full h-full object-cover"
                        loading="lazy"
                      />
                    </button>
                    <button
                      type="button"
                      onClick={() => onSelectZone(dept.id)}
                      className="flex-1 min-w-0 text-right cursor-pointer"
                    >
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-sm font-semibold text-stone-100 truncate">
                          {dept.name}
                        </span>
                        {dept.deskCount > 0 && (
                          <span className="text-xs text-amber-400 tabular-nums shrink-0">
                            {dept.deskCount} {dept.deskCount === 1 ? 'مكتب' : 'مكاتب'}
                          </span>
                        )}
                      </div>
                      <div className="mt-1 text-xs text-stone-400 flex items-center gap-1.5">
                        <span className="shrink-0">{dept.locationLabel}</span>
                        {staff.length > 0 && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="truncate">
                              {staff.map((s) => s.firstName).join('، ')}
                            </span>
                          </>
                        )}
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenPhoto(dept.id)}
                      aria-label={`عرض التصميم الواقعي — ${dept.name}`}
                      className="self-center p-1.5 rounded-md bg-stone-900 border border-stone-700 text-amber-300 hover:border-amber-400 cursor-pointer shrink-0"
                    >
                      <Images className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {tab === 'employees' && (
          <div className="space-y-3">
            <div className="space-y-2">
              <div className="relative">
                <Search className="w-4 h-4 text-stone-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="ابحث بالاسم الأول أو المسمى الوظيفي..."
                  aria-label="بحث عن موظف"
                  className="w-full pr-9 pl-3 py-2 rounded-lg bg-stone-900 border border-stone-700 text-xs text-stone-100 placeholder:text-stone-500 focus:outline-none focus:border-amber-500"
                />
              </div>
              <select
                value={deptFilter}
                onChange={(e) => setDeptFilter(e.target.value as ZoneId | 'all')}
                aria-label="تصفية حسب الإدارة"
                className="w-full px-3 py-2 rounded-lg bg-stone-900 border border-stone-700 text-xs text-stone-200 focus:outline-none focus:border-amber-500"
              >
                <option value="all">جميع الإدارات (34 موظفًا وموظفة)</option>
                {DEPARTMENTS.filter((d) => d.deskCount > 0).map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name} ({d.deskCount})
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              {filteredEmployees.map((emp) => {
                const dept = getDepartmentById(emp.departmentId);
                return (
                  <button
                    key={emp.id}
                    type="button"
                    onClick={() => onSelectEmployee(emp)}
                    className="w-full text-right p-2.5 rounded-lg bg-stone-900/70 border border-stone-800 hover:border-amber-500/60 hover:bg-stone-800/80 transition-colors cursor-pointer"
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-sm font-bold text-stone-100">{emp.firstName}</span>
                      <span className="text-xs text-amber-400">{emp.title}</span>
                    </div>
                    <div className="mt-0.5 text-xs text-stone-400">
                      {dept.name} · {dept.locationLabel}
                    </div>
                  </button>
                );
              })}
              {filteredEmployees.length === 0 && (
                <p className="text-xs text-stone-400 text-center py-6">
                  لا توجد نتائج مطابقة للبحث الحالي.
                </p>
              )}
            </div>
          </div>
        )}

        {tab === 'floorplan' && (
          <div className="space-y-3">
            <button
              type="button"
              onClick={() => onOpenPhoto('atrium')}
              className="w-full rounded-lg overflow-hidden border border-stone-800 hover:border-amber-400 transition-colors cursor-pointer bg-stone-900 text-right"
            >
              <img
                src={MASTER_OVERVIEW_PHOTO.url}
                alt={MASTER_OVERVIEW_PHOTO.label}
                className="w-full h-32 object-cover"
              />
              <div className="px-3 py-2 flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-amber-300">
                  {MASTER_OVERVIEW_PHOTO.label}
                </span>
                <Images className="w-3.5 h-3.5 text-stone-400 shrink-0" />
              </div>
            </button>

            <p className="text-xs text-stone-400 leading-relaxed">
              المخطط المعماري للمبنى (شبكة 3×3 من الأجنحة الزجاجية تفصلها ممرات رخامية مضيئة). اضغط على أي جناح للانتقال الفوري إليه:
            </p>
            <div className="bg-stone-900 border border-stone-800 rounded-lg p-2.5">
              <div className="text-[11px] text-stone-400 text-center pb-2">▲ الصف الخلفي (الواجهة الزجاجية الخلفية)</div>

              <div className="grid grid-cols-3 gap-2 text-[11px] leading-tight">
                {/* Back row (-Z, RTL order: Right -> Center -> Left) */}
                <button
                  type="button"
                  onClick={() => onSelectZone('financial')}
                  className={`p-2 rounded border text-center cursor-pointer transition-colors ${
                    activeZoneId === 'financial'
                      ? 'border-amber-400 bg-stone-800'
                      : 'border-stone-700 bg-stone-800/50 hover:border-amber-400'
                  }`}
                >
                  <div className="font-semibold text-stone-100">المعالجات المالية</div>
                  <div className="text-amber-400 text-[10px] tabular-nums">4 مكاتب</div>
                </button>
                <button
                  type="button"
                  onClick={() => onSelectZone('planning')}
                  className={`p-2 rounded border text-center cursor-pointer transition-colors ${
                    activeZoneId === 'planning'
                      ? 'border-amber-400 bg-stone-800'
                      : 'border-stone-700 bg-stone-800/50 hover:border-amber-400'
                  }`}
                >
                  <div className="font-semibold text-stone-100">التخطيط والأداء</div>
                  <div className="text-amber-400 text-[10px] tabular-nums">3 مكاتب</div>
                </button>
                <button
                  type="button"
                  onClick={() => onSelectZone('ceo')}
                  className={`p-2 rounded border text-center cursor-pointer transition-colors ${
                    activeZoneId === 'ceo'
                      ? 'border-amber-400 bg-amber-950/40'
                      : 'border-amber-600/60 bg-amber-950/25 hover:border-amber-400'
                  }`}
                >
                  <div className="font-semibold text-amber-200">الرئيس التنفيذي</div>
                  <div className="text-amber-400 text-[10px]">ماجد · 1 مكتب</div>
                </button>

                {/* Middle row (Z = 0, RTL order: Right -> Center -> Left) */}
                <button
                  type="button"
                  onClick={() => onSelectZone('cx')}
                  className={`p-2 rounded border text-center cursor-pointer transition-colors ${
                    activeZoneId === 'cx'
                      ? 'border-amber-400 bg-stone-800'
                      : 'border-stone-700 bg-stone-800/50 hover:border-amber-400'
                  }`}
                >
                  <div className="font-semibold text-stone-100">تجربة العملاء</div>
                  <div className="text-amber-400 text-[10px] tabular-nums">4 مكاتب</div>
                </button>
                <button
                  type="button"
                  onClick={() => onSelectZone('legal')}
                  className={`p-2 rounded border text-center cursor-pointer transition-colors ${
                    activeZoneId === 'legal'
                      ? 'border-amber-400 bg-stone-800'
                      : 'border-stone-700 bg-stone-800/50 hover:border-amber-400'
                  }`}
                >
                  <div className="font-semibold text-stone-100">المراجعة القانونية</div>
                  <div className="text-amber-400 text-[10px] tabular-nums">3 مكاتب</div>
                </button>
                <button
                  type="button"
                  onClick={() => onSelectZone('quality')}
                  className={`p-2 rounded border text-center cursor-pointer transition-colors ${
                    activeZoneId === 'quality'
                      ? 'border-amber-400 bg-stone-800'
                      : 'border-stone-700 bg-stone-800/50 hover:border-amber-400'
                  }`}
                >
                  <div className="font-semibold text-stone-100">الجودة والرقابة</div>
                  <div className="text-amber-400 text-[10px] tabular-nums">3 مكاتب</div>
                </button>

                {/* Front row (+Z, RTL order: Right -> Center -> Left) */}
                <button
                  type="button"
                  onClick={() => onSelectZone('collections')}
                  className={`p-2 rounded border text-center cursor-pointer transition-colors ${
                    activeZoneId === 'collections'
                      ? 'border-amber-400 bg-stone-800'
                      : 'border-stone-700 bg-stone-800/50 hover:border-amber-400'
                  }`}
                >
                  <div className="font-semibold text-stone-100">إدارة التحصيل</div>
                  <div className="text-amber-400 text-[10px] tabular-nums">8 مكاتب</div>
                </button>
                <button
                  type="button"
                  onClick={() => onSelectZone('tech_ai')}
                  className={`p-2 rounded border text-center cursor-pointer transition-colors ${
                    activeZoneId === 'tech_ai'
                      ? 'border-amber-400 bg-stone-800'
                      : 'border-stone-700 bg-stone-800/50 hover:border-amber-400'
                  }`}
                >
                  <div className="font-semibold text-stone-100">التقنية والذكاء</div>
                  <div className="text-amber-400 text-[10px] tabular-nums">4 مكاتب</div>
                </button>
                <button
                  type="button"
                  onClick={() => onSelectZone('analytics')}
                  className={`p-2 rounded border text-center cursor-pointer transition-colors ${
                    activeZoneId === 'analytics'
                      ? 'border-amber-400 bg-stone-800'
                      : 'border-stone-700 bg-stone-800/50 hover:border-amber-400'
                  }`}
                >
                  <div className="font-semibold text-stone-100">تحليل المحافظ</div>
                  <div className="text-amber-400 text-[10px] tabular-nums">4 مكاتب</div>
                </button>
              </div>

              <button
                type="button"
                onClick={() => onSelectZone('atrium')}
                className={`w-full mt-2.5 py-2 rounded border text-center text-[11px] cursor-pointer transition-colors ${
                  activeZoneId === 'atrium'
                    ? 'border-amber-400 bg-stone-800 text-amber-200'
                    : 'border-stone-700 bg-stone-950 hover:border-amber-400 text-stone-300'
                }`}
              >
                ▼ البهو الرئيسي والممرات الرخامية
              </button>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
