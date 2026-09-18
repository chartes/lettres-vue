<template>
  <app-button
    type="is-primary"
    :label="label"
    class="create-btn"
    :loading="loading"
    @click="click"
  />
</template>

<script>
import AppButton from "@/components/ui/AppButton.vue";

export default {
  name: "CreateButton",
  components: { AppButton },
  props: {
    label: {type: String, required: true},
    loading: {type: Boolean, required: false},
  },
  emits: ["click"],
  methods: {
    click(evt) {
      this.$emit('click', evt);
    }
  }
}
</script>


<style lang="scss">
@import "@/assets/sass/main.scss";
@import "@/assets/sass/components/_buttons.scss";
</style>