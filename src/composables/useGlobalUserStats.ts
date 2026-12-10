import { ref, onMounted } from 'vue';
import type { StatResponse } from '@/types/stats';
import { getGlobalUserStats } from '@/api';

export function useGlobalUserStats() {
    const totalUsersStat = ref<StatResponse>({ count: 0, growth: 0 });
    const isLoading = ref(false);

    async function fetchGlobalStats() {
        isLoading.value = true;
        try {
            const res = await getGlobalUserStats();
            if (res.ok) {
                totalUsersStat.value = res.data;
            }
        } finally {
            isLoading.value = false;
        }
    }

    onMounted(fetchGlobalStats);

    return {
        totalUsersStat,
        isLoading,
        refreshGlobalStats: fetchGlobalStats,
    };
}
