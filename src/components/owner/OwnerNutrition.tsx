import { useState } from 'react';
import { Edit3, Plus, Trash2, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { DietPlan, MealItem } from '../../types';
import { generateId } from '../../utils/format';

export function OwnerNutrition() {
  const { activeOwnerGym, members, dietPlans, saveDietPlan, deleteDietPlan } = useApp();
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | undefined>(undefined);

  const gymMembers = members.filter((m) => m.gymId === activeOwnerGym?.id);
  const gymPlans = dietPlans.filter((d) => d.gymId === activeOwnerGym?.id);

  const [title, setTitle] = useState('');
  const [goal, setGoal] = useState('Lean muscle & strength');
  const [targetScope, setTargetScope] = useState<'individual' | 'tier'>('individual');
  const [memberId, setMemberId] = useState(gymMembers[0]?.id || '');
  const [tierName, setTierName] = useState(activeOwnerGym?.plans[0]?.name || 'Monthly Access');
  const [dailyCalories, setDailyCalories] = useState(2200);
  const [proteinG, setProteinG] = useState(150);
  const [carbsG, setCarbsG] = useState(230);
  const [fatsG, setFatsG] = useState(70);
  const [hydrationLiters, setHydrationLiters] = useState(3.2);
  const [notes, setNotes] = useState('');
  const [meals, setMeals] = useState<MealItem[]>([
    { id: generateId('meal'), name: 'Breakfast', time: '08:00 AM', calories: 550, proteinG: 38, carbsG: 62, fatsG: 16, foods: '3 eggs, oats, berries' },
    { id: generateId('meal'), name: 'Lunch', time: '01:00 PM', calories: 680, proteinG: 48, carbsG: 76, fatsG: 18, foods: 'Grilled chicken/paneer, rice, greens' },
  ]);

  const openCreate = () => {
    setEditingId(undefined);
    setTitle('');
    setGoal('Lean muscle & strength');
    setTargetScope('individual');
    setMemberId(gymMembers[0]?.id || '');
    setTierName(activeOwnerGym?.plans[0]?.name || 'Monthly Access');
    setDailyCalories(2200);
    setProteinG(150);
    setCarbsG(230);
    setFatsG(70);
    setHydrationLiters(3.2);
    setNotes('');
    setMeals([
      { id: generateId('meal'), name: 'Breakfast', time: '08:00 AM', calories: 550, proteinG: 38, carbsG: 62, fatsG: 16, foods: '3 eggs or tofu scramble, rolled oats, fruit' },
      { id: generateId('meal'), name: 'Lunch', time: '01:00 PM', calories: 680, proteinG: 48, carbsG: 76, fatsG: 18, foods: '180g protein source, steamed rice, mixed vegetables' },
    ]);
    setEditorOpen(true);
  };

  const openEdit = (plan: DietPlan) => {
    setEditingId(plan.id);
    setTitle(plan.title);
    setGoal(plan.goal);
    setTargetScope(plan.targetScope);
    setMemberId(plan.memberId || gymMembers[0]?.id || '');
    setTierName(plan.tierName || activeOwnerGym?.plans[0]?.name || '');
    setDailyCalories(plan.dailyCalories);
    setProteinG(plan.proteinG);
    setCarbsG(plan.carbsG);
    setFatsG(plan.fatsG);
    setHydrationLiters(plan.hydrationLiters);
    setNotes(plan.notes);
    setMeals(plan.meals);
    setEditorOpen(true);
  };

  const addMealRow = () => {
    if (meals.length >= 8) return;
    setMeals((prev) => [
      ...prev,
      { id: generateId('meal'), name: 'Snack', time: '05:00 PM', calories: 300, proteinG: 20, carbsG: 30, fatsG: 10, foods: '' },
    ]);
  };

  const updateMeal = (id: string, patch: Partial<MealItem>) => {
    setMeals((prev) => prev.map((m) => (m.id === id ? { ...m, ...patch } : m)));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeOwnerGym || !title.trim()) return;
    const assignedMember = gymMembers.find((m) => m.id === memberId);
    await saveDietPlan({
      id: editingId,
      gymId: activeOwnerGym.id,
      title: title.trim(),
      goal: goal.trim(),
      targetScope,
      memberId: targetScope === 'individual' ? assignedMember?.id : undefined,
      memberUserId: targetScope === 'individual' ? assignedMember?.userId : undefined,
      memberName: targetScope === 'individual' ? assignedMember?.name : undefined,
      tierName: targetScope === 'tier' ? tierName : undefined,
      dailyCalories: Number(dailyCalories),
      proteinG: Number(proteinG),
      carbsG: Number(carbsG),
      fatsG: Number(fatsG),
      hydrationLiters: Number(hydrationLiters),
      notes: notes.trim(),
      meals,
    });
    setEditorOpen(false);
  };

  if (!activeOwnerGym) {
    return (
      <div className="rounded-2xl bg-white dark:bg-[#0A110E] border border-zinc-200 dark:border-zinc-800 p-12 text-center">
        <h2 className="font-display text-xl font-semibold text-zinc-900 dark:text-zinc-100">
          List your gym first
        </h2>
        <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-2">
          Create your gym profile before assigning personalized diet and nutrition plans.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
            Nutrition Guidance · {activeOwnerGym.name}
          </p>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100 mt-1">
            Diet plans & macro blueprints
          </h1>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="h-10 px-4 rounded-lg bg-[#39FF14] hover:bg-[#B4FF00] text-[#040705] font-semibold text-sm font-medium inline-flex items-center gap-2 transition-colors self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          Create diet plan
        </button>
      </div>

      {gymPlans.length === 0 ? (
        <div className="rounded-xl bg-white dark:bg-[#0A110E] border border-zinc-200 dark:border-zinc-800 p-10 text-center">
          <p className="text-sm text-zinc-600 dark:text-zinc-400 mb-4">
            No nutrition plans created for this gym yet.
          </p>
          <button
            type="button"
            onClick={openCreate}
            className="h-10 px-4 rounded-lg bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-sm font-medium"
          >
            Build first plan
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {gymPlans.map((plan) => (
            <div
              key={plan.id}
              className="rounded-xl bg-white dark:bg-[#0A110E] border border-zinc-200/80 dark:border-zinc-800 p-5 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400">
                      {plan.targetScope === 'individual'
                        ? `Assigned to ${plan.memberName || 'Member'}`
                        : `Membership Tier · ${plan.tierName}`}
                    </p>
                    <h2 className="font-display text-lg font-semibold text-zinc-900 dark:text-zinc-100 mt-0.5">
                      {plan.title}
                    </h2>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">{plan.goal}</p>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEdit(plan)}
                      className="h-8 w-8 rounded-lg flex items-center justify-center text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                      aria-label="Edit plan"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void deleteDietPlan(plan.id)}
                      className="h-8 w-8 rounded-lg flex items-center justify-center text-zinc-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30"
                      aria-label="Delete plan"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Macro summary */}
                <div className="grid grid-cols-4 gap-2 py-4 my-4 border-y border-zinc-100 dark:border-zinc-800 text-center">
                  <div>
                    <p className="font-mono text-base font-semibold text-zinc-900 dark:text-zinc-100 tabular-nums">
                      {plan.dailyCalories}
                    </p>
                    <p className="text-[11px] text-zinc-500">kcal</p>
                  </div>
                  <div>
                    <p className="font-mono text-base font-semibold text-zinc-900 dark:text-zinc-100 tabular-nums">
                      {plan.proteinG}g
                    </p>
                    <p className="text-[11px] text-zinc-500">Protein</p>
                  </div>
                  <div>
                    <p className="font-mono text-base font-semibold text-zinc-900 dark:text-zinc-100 tabular-nums">
                      {plan.carbsG}g
                    </p>
                    <p className="text-[11px] text-zinc-500">Carbs</p>
                  </div>
                  <div>
                    <p className="font-mono text-base font-semibold text-zinc-900 dark:text-zinc-100 tabular-nums">
                      {plan.fatsG}g
                    </p>
                    <p className="text-[11px] text-zinc-500">Fats</p>
                  </div>
                </div>

                <div className="space-y-2.5">
                  {plan.meals.map((meal) => (
                    <div key={meal.id} className="flex items-start justify-between gap-3 text-sm">
                      <div className="min-w-0">
                        <p className="font-medium text-zinc-900 dark:text-zinc-100">
                          {meal.name}{' '}
                          <span className="font-mono text-xs font-normal text-zinc-500">
                            · {meal.time}
                          </span>
                        </p>
                        <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5 leading-relaxed">
                          {meal.foods}
                        </p>
                      </div>
                      <span className="font-mono text-xs text-zinc-600 dark:text-zinc-400 shrink-0 tabular-nums">
                        {meal.calories} kcal
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {plan.notes && (
                <p className="mt-4 pt-3 border-t border-zinc-100 dark:border-zinc-800 text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                  Note: {plan.notes}
                </p>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Editor Modal */}
      {editorOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white dark:bg-[#0A110E] border border-zinc-200 dark:border-zinc-800">
            <div className="sticky top-0 bg-white dark:bg-[#0A110E] flex items-center justify-between px-6 py-4 border-b border-zinc-100 dark:border-zinc-800 z-10">
              <h3 className="font-display text-lg font-semibold text-zinc-900 dark:text-zinc-100">
                {editingId ? 'Edit nutrition plan' : 'Create nutrition plan'}
              </h3>
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                className="h-9 w-9 flex items-center justify-center rounded-lg text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={(e) => void handleSave(e)} className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">Plan title *</label>
                  <input
                    required
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Fat Loss & Retention"
                    className="w-full h-10 px-3 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-sm text-zinc-900 dark:text-zinc-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">Goal</label>
                  <input
                    type="text"
                    value={goal}
                    onChange={(e) => setGoal(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-sm text-zinc-900 dark:text-zinc-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">Assign to</label>
                  <select
                    value={targetScope}
                    onChange={(e) => setTargetScope(e.target.value as 'individual' | 'tier')}
                    className="w-full h-10 px-3 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-sm text-zinc-900 dark:text-zinc-100"
                  >
                    <option value="individual">Individual member</option>
                    <option value="tier">Membership tier</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                    {targetScope === 'individual' ? 'Select member' : 'Select plan tier'}
                  </label>
                  {targetScope === 'individual' ? (
                    <select
                      value={memberId}
                      onChange={(e) => setMemberId(e.target.value)}
                      className="w-full h-10 px-3 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-sm text-zinc-900 dark:text-zinc-100"
                    >
                      {gymMembers.map((m) => (
                        <option key={m.id} value={m.id}>{m.name} ({m.membershipCode})</option>
                      ))}
                    </select>
                  ) : (
                    <select
                      value={tierName}
                      onChange={(e) => setTierName(e.target.value)}
                      className="w-full h-10 px-3 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-sm text-zinc-900 dark:text-zinc-100"
                    >
                      {(activeOwnerGym?.plans || []).map((p) => (
                        <option key={p.id} value={p.name}>{p.name}</option>
                      ))}
                    </select>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                {[
                  { label: 'Calories', val: dailyCalories, set: setDailyCalories },
                  { label: 'Protein (g)', val: proteinG, set: setProteinG },
                  { label: 'Carbs (g)', val: carbsG, set: setCarbsG },
                  { label: 'Fats (g)', val: fatsG, set: setFatsG },
                  { label: 'Water (L)', val: hydrationLiters, set: setHydrationLiters },
                ].map((f) => (
                  <div key={f.label}>
                    <label className="block text-[11px] text-zinc-500 mb-1">{f.label}</label>
                    <input
                      type="number"
                      step={f.label.includes('Water') ? '0.1' : '1'}
                      value={f.val}
                      onChange={(e) => f.set(Number(e.target.value))}
                      className="w-full h-9 px-2.5 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-sm font-mono tabular-nums text-zinc-900 dark:text-zinc-100"
                    />
                  </div>
                ))}
              </div>

              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-medium text-zinc-700 dark:text-zinc-300">Daily meals</label>
                  <button
                    type="button"
                    onClick={addMealRow}
                    className="text-xs font-medium text-emerald-700 dark:text-[#39FF14] hover:underline"
                  >
                    + Add meal
                  </button>
                </div>
                {meals.map((meal) => (
                  <div key={meal.id} className="grid grid-cols-12 gap-2 items-center">
                    <input
                      type="text"
                      value={meal.name}
                      onChange={(e) => updateMeal(meal.id, { name: e.target.value })}
                      placeholder="Meal"
                      className="col-span-3 h-9 px-2.5 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-xs text-zinc-900 dark:text-zinc-100"
                    />
                    <input
                      type="text"
                      value={meal.time}
                      onChange={(e) => updateMeal(meal.id, { time: e.target.value })}
                      placeholder="08:00 AM"
                      className="col-span-2 h-9 px-2 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-xs font-mono text-zinc-900 dark:text-zinc-100"
                    />
                    <input
                      type="text"
                      value={meal.foods}
                      onChange={(e) => updateMeal(meal.id, { foods: e.target.value })}
                      placeholder="Foods list"
                      className="col-span-5 h-9 px-2.5 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-xs text-zinc-900 dark:text-zinc-100"
                    />
                    <input
                      type="number"
                      value={meal.calories}
                      onChange={(e) => updateMeal(meal.id, { calories: Number(e.target.value) })}
                      placeholder="kcal"
                      className="col-span-2 h-9 px-2 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-xs font-mono tabular-nums text-zinc-900 dark:text-zinc-100"
                    />
                  </div>
                ))}
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">Coach notes</label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Hydration timing, rest-day notes, substitutions..."
                  className="w-full p-3 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-sm text-zinc-900 dark:text-zinc-100"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditorOpen(false)}
                  className="h-10 px-4 rounded-lg border border-zinc-200 dark:border-zinc-700 text-sm font-medium text-zinc-700 dark:text-zinc-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="h-10 px-5 rounded-lg bg-[#39FF14] hover:bg-[#B4FF00] text-[#040705] font-semibold text-sm font-medium transition-colors"
                >
                  {editingId ? 'Save changes' : 'Assign plan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
