import { ref, watch, onMounted } from 'vue';
import type { StatResponse } from '@/types/stats';
import type { StatPeriod } from '@/components/TimedStatGroup.vue';
import { getTimedGlobalStats } from '@/api';

const PERIOD_TO_DAYS: Record<StatPeriod, number> = {
    '1d': 1,
    '3d': 3,
    '7d': 7,
    '1m': 30,
};

export function useTimedGlobalStats(initialPeriod: StatPeriod = '7d') {
    const statsPeriod = ref<StatPeriod>(initialPeriod);
    const isLoading = ref(false);

    const activeUsersStat = ref<StatResponse>({ count: 0, growth: 0 });
    const newChatsStat = ref<StatResponse>({ count: 0, growth: 0 });
    const messagesStat = ref<StatResponse>({ count: 0, growth: 0 });

    async function fetchTimedStats() {
        isLoading.value = true;
        try {
            const res = await getTimedGlobalStats({
                timeSpan: PERIOD_TO_DAYS[statsPeriod.value],
            });
            if (res.ok) {
                activeUsersStat.value = res.data.activeUserStats;
                newChatsStat.value = res.data.newChatStats;
                messagesStat.value = res.data.newMessageStats;
            }
        } finally {
            isLoading.value = false;
        }
    }

    watch(statsPeriod, fetchTimedStats);

    onMounted(fetchTimedStats);

    return {
        statsPeriod,
        activeUsersStat,
        newChatsStat,
        messagesStat,
        isLoading,
        refreshTimedStats: fetchTimedStats,
    };
}
