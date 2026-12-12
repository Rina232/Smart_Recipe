<!-- src/components/DecoIcon.vue -->
<script setup lang="ts">
interface Props {
    name: 'apple' | 'bacon' | 'bowl-noodles' | 'burger' | 'chef-hat' | 'fish' | 'toast';
}

defineProps<Props>();
</script>

<template>
    <img
        :src="`/icons/deco/${name}.svg`"
        alt=""
        aria-hidden="true"
        class="deco-icon"
    />
</template>

<style scoped lang="scss">
.deco-icon {
    position: absolute;
    width: clamp(84px, 8.9vw, 128px);
    height: clamp(84px, 8.9vw, 128px);
    filter: blur(clamp(2.5px, 0.32vw, 4.5px));
    will-change: transform;
    pointer-events: none;
    user-select: none;
}
</style>
