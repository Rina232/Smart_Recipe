import { ref } from 'vue';

export type ToastVariant = 'error' | 'warning' | 'success' | 'info';

export interface ToastItemData {
    id: number;
    title: string;
    message?: string;
    variant: ToastVariant;
    duration: number;
}

const toasts = ref<ToastItemData[]>([]);
let nextId = 1;

export function useToast() {
    function addToast(
        title: string,
        message?: string,
        variant: ToastVariant = 'error',
        duration = 5000
    ) {
        const id = nextId++;
        toasts.value.push({
            id,
            title,
            message,
            variant,
            duration,
        });
        return id;
    }

    function removeToast(id: number) {
        toasts.value = toasts.value.filter((item) => item.id !== id);
    }

    return {
        toasts,
        addToast,
        removeToast,
    };
}
