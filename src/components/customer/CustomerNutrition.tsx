import { Droplets, Utensils } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export function CustomerNutrition() {
  const { dietPlans, customerMembership, gyms } = useApp();

  const relevantPlans = dietPlans.filter((plan) => {
    if (!customerMembership) return plan.targetScope === 'tier';
    return (
      plan.memberId === customerMembership.id ||
      plan.memberUserId === customerMembership.userId ||
      (plan.targetScope === 'tier' &&
        plan.gymId === customerMembership.gymId &&
        (!plan.tierName || plan.tierName === customerMembership.planName))
    );
  });

  const displayPlans = relevantPlans;

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
          Personalized Nutrition
        </p>
        <h1 className="font-display text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100 mt-1">
          Daily meal plan & macro targets
        </h1>
      </div>

      {displayPlans.length === 0 ? (
        <div className="rounded-xl bg-white dark:bg-[#10182A] border border-zinc-200 dark:border-[#1C2B45] p-12 text-center">
          <Utensils className="w-8 h-8 mx-auto text-zinc-400 mb-3" />
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Your gym coach hasn’t assigned a nutrition plan yet.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {displayPlans.map((plan) => {
            const gymName = gyms.find((g) => g.id === plan.gymId)?.name || 'Coach Blueprint';
            return (
              <div
                key={plan.id}
                className="rounded-2xl bg-white dark:bg-[#10182A] border border-zinc-200/80 dark:border-[#1C2B45] overflow-hidden"
              >
                <div className="p-5 sm:p-6 border-b border-zinc-100 dark:border-[#1C2B45]">
                  <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                    <div>
                      <p className="text-xs text-zinc-500 dark:text-zinc-400">
                        {gymName} ·{' '}
                        {plan.targetScope === 'individual' ? 'Assigned to you' : `Tier plan · ${plan.tierName}`}
                      </p>
                      <h2 className="font-display text-xl sm:text-2xl font-semibold text-zinc-900 dark:text-zinc-100 mt-1">
                        {plan.title}
                      </h2>
                      <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-0.5">{plan.goal}</p>
                    </div>
                    <div className="flex items-center gap-1.5 text-xs font-medium text-sky-700 dark:text-sky-400">
                      <Droplets className="w-4 h-4" />
                      <span className="font-mono tabular-nums">{plan.hydrationLiters} L</span> water daily
                    </div>
                  </div>

                  {/* Macro Grid */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-5">
                    {[
                      { label: 'Daily calories', value: `${plan.dailyCalories}`, unit: 'kcal' },
                      { label: 'Protein', value: `${plan.proteinG}`, unit: 'g' },
                      { label: 'Carbohydrates', value: `${plan.carbsG}`, unit: 'g' },
                      { label: 'Healthy fats', value: `${plan.fatsG}`, unit: 'g' },
                    ].map((macro) => (
                      <div
                        key={macro.label}
                        className="rounded-xl bg-zinc-50 dark:bg-zinc-900/80 border border-zinc-100 dark:border-[#1C2B45] p-3.5"
                      >
                        <p className="text-[11px] text-zinc-500 dark:text-zinc-400">{macro.label}</p>
                        <p className="font-mono text-xl font-semibold text-zinc-900 dark:text-zinc-100 mt-1 tabular-nums">
                          {macro.value}
                          <span className="text-xs font-normal text-zinc-500 ml-1">{macro.unit}</span>
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Daily Meals Timeline */}
                <div className="divide-y divide-zinc-100 dark:divide-zinc-800/70">
                  {plan.meals.map((meal) => (
                    <div key={meal.id} className="px-5 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-baseline gap-2.5">
                          <span className="font-mono text-xs font-medium text-[#0066FF] dark:text-[#00A3FF] tabular-nums shrink-0">
                            {meal.time}
                          </span>
                          <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                            {meal.name}
                          </h3>
                        </div>
                        <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-1 leading-relaxed">
                          {meal.foods}
                        </p>
                      </div>
                      <div className="text-xs font-mono text-zinc-500 dark:text-zinc-400 tabular-nums shrink-0 sm:text-right">
                        <p className="font-semibold text-zinc-900 dark:text-zinc-100">{meal.calories} kcal</p>
                        <p className="mt-0.5">P {meal.proteinG} · C {meal.carbsG} · F {meal.fatsG}</p>
                      </div>
                    </div>
                  ))}
                </div>

                {plan.notes && (
                  <div className="px-5 sm:px-6 py-4 bg-zinc-50/70 dark:bg-zinc-900/40 border-t border-zinc-100 dark:border-[#1C2B45] text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                    <span className="font-medium text-zinc-900 dark:text-zinc-200">Coach guidance: </span>
                    {plan.notes}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
