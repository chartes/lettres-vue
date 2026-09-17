<template>
  <div class="wizard-center-form">
    <app-field label="Nom de l'institution *">
      <app-input
        v-model="name"
        placeholder="Paris, Bibl. nat. Fr."
      />
    </app-field>
    <app-field label="Identifiant de référence">
      <app-input
        v-model="idRef"
        placeholder="https://data.bnf.fr/ark:/12148/cb123351707"
      />
    </app-field>

    <app-button
      type="is-primary is-pulled-right"
      :disabled="!name"
      @click="addInstitution"
    >
      Ajouter
    </app-button>
  </div>
</template>

<script>
import AppButton from "@/components/ui/AppButton.vue";
import AppField from "@/components/ui/AppField.vue";
import AppInput from "@/components/ui/AppInput.vue";

export default {
  name: "InstitutionTextInputForm",
  components: { AppButton, AppField, AppInput },
  emits: ["manage-witness-data", "goto-wizard-step"],
  data() {
    return {
      name: null,
      idRef: null,
    };
  },
  watch: {},
  methods: {
    manageWitnessData(evt) {
      this.$emit("manage-witness-data", evt);
    },
    updateWitness() {
      this.manageWitnessData({
        action: { name: "set-institution" },
        data: { name: this.name, ref: this.idRef },
      });
    },
    addInstitution() {
      this.updateWitness();
      this.$emit("goto-wizard-step", "classification");
    },
  },
};
</script>

<style lang="scss" scoped>
.wizard-center-form {
  padding-top: 75px;
  padding-left: 12px;
  width: 80%;
}
</style>
