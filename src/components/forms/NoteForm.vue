<template>
  <div
    v-if="inputData && !inputList && !noteIdToDelete"
    class="modal-card note-form"
  >
    <header class="is-uppercase is-size-2 mb-5">
      <h1>{{ $attrs.header }} : {{ inputData && inputData.note || inputData && inputData.formats.note ? "éditer la note" : "nouvelle note" }}</h1>
    </header>
    <div class="editor">
      <rich-text-editor
        v-model="form.content"
        :formats="[
          ['bold', 'italic', 'superscript', 'underline', 'del'],
          ['link', 'person', 'location', 'cite'],
        ]"
        @add-place="addPlace($event, 'note')"
        @add-person="addPerson($event, 'note')"
      />
    </div>
    <div class="buttons">
      <app-button
        type="is-primary"
        size="is-medium"
        @click="submitAction"
      >
        Sauvegarder
      </app-button>
      <app-button
        :title="inputData.note ? 'Revenir au document' : 'Revenir à l\'éditeur'"
        type="is-primary"
        size="is-medium"
        @click="cancelAction"
      >
        Annuler
      </app-button>
      <!--<app-button
        v-if="inputData.note || inputData.formats.note"
        type="is-primary"
        size="is-medium"
        @click="deleteAction(parseInt(inputData.note || inputData.formats.note.id))"
      >
        Supprimer l'appel de note
      </app-button>-->
      <!--<modal-confirm-note-delete
        v-if="noteIdToDelete"
        :note-id="noteIdToDelete ? noteIdToDelete : null"
        :cancel="cancelNoteDelete"
        :submit="confirmNoteDelete"
      />-->
    </div>
  </div>
  <div
    v-else-if="noteIdToDelete"
    class="modal-card note-form"
  >
    <modal-confirm-note-delete
      v-if="noteIdToDelete"
      :note-id="noteIdToDelete ? noteIdToDelete : null"
      :cancel="cancelNoteDelete"
      :submit="confirmNoteDelete"
    />
  </div>
  <div
    v-else
    class="modal-card note-form"
  >
    <header class="is-uppercase is-size-2 mb-5">
      <h1>{{ $attrs.header }} : {{ existingNote ? "lier cet appel à une autre note" : "lier cet appel à une note"}}</h1>
    </header>
    <div
      v-if="!existingNote"
      class="editor"
    >
      <app-table
        ref="multiSortTable"
        :data="notesList"
        :narrowed="true"
        :mobile-cards="true"
        v-model:selected="selected"
        class="note-table"
      >
        <!-- for admins debugging  : show NoteID
        <app-table-column v-slot="props" field="id" label="ID">
          <div class="id">
            {{ props.row.id }}
          </div>
        </app-table-column>
        -->
        <app-table-column v-slot="props" field="description" label="Note">
          <div
            class="description"
            v-html="props.row.content"
          />
        </app-table-column>
        <template #empty>
          <div class="has-text-centered">Aucun résultat</div>
        </template>
      </app-table>
    </div>
    <div
      v-else
      class="editor"
    >
      <app-table
        ref="multiSortTable"
        :data="[existingNote]"
        :narrowed="true"
        :mobile-cards="true"
        v-model:selected="selected"
        class="note-table"
      >
        <!-- for admins debugging  : show NoteID
        <app-table-column v-slot="props" field="id" label="ID">
          <div class="id">
            {{ props.row.id }}
          </div>
        </app-table-column>
        -->
        <app-table-column v-slot="props" field="description" label="L'appel renvoie actuellement à la note :">
          <div
            class="description"
            v-html="props.row.content"
          />
        </app-table-column>
        <!--<template #empty>
          <div class="has-text-centered">Aucun résultat</div>
        </template>-->
      </app-table>
      <app-table
        ref="multiSortTable"
        :data="notesList.filter(n => n.id !== existingNote.id)"
        :narrowed="true"
        :mobile-cards="true"
        v-model:selected="selected"
        class="note-table"
      >
        <!-- for admins debugging  : show NoteID
        <app-table-column v-slot="props" field="id" label="ID">
          <div class="id">
            {{ props.row.id }}
          </div>
        </app-table-column>
        -->
        <app-table-column v-slot="props" field="description" label="Associer cet appel de note à une autre note :">
          <div
            class="description"
            v-html="props.row.content"
          />
        </app-table-column>
        <template #empty>
          <div class="has-text-centered">Aucun résultat</div>
        </template>
      </app-table>

    </div>
    <div class="buttons">
      <app-button
        :title="!selected ? 'Sélectionner une note' : existingNote && existingNote.id === selected.id ? 'Choisir une autre note pour cet appel' : ''"
        :disabled="!selected || existingNote && existingNote.id === selected.id"
        type="is-primary"
        size="is-medium"
        @click="linkAction"
      >
        Associer à cette note
      </app-button>
      <app-button
        title="Revenir à l'éditeur"
        type="is-primary"
        size="is-medium"
        @click="cancelAction"
      >
        Annuler
      </app-button>
    </div>
  </div>
</template>

<script>
import { defineAsyncComponent } from "vue";
import { mapState } from "vuex";
import ModalConfirmNoteDelete from "@/components/forms/ModalConfirmNoteDelete.vue";
//import IconPenEdit from "@/components/ui/icons/IconPenEdit.vue";
//import IconBin from "@/components/ui/icons/IconBin.vue";
import AppButton from "@/components/ui/AppButton.vue";

import AppTable from "@/components/ui/AppTable.vue";
import AppTableColumn from "@/components/ui/AppTableColumn.vue";

export default {
  name: "NoteForm",
  components: {
    ModalConfirmNoteDelete,
    AppButton,
    AppTable,
    AppTableColumn,
    // chargé à la demande : l'éditeur et ce formulaire s'importent mutuellement
    RichTextEditor: defineAsyncComponent(() => import("./fields/RichTextEditor.vue")),
  },
  props: {
      inputData: {
        type: Object,
        default: () => {
          return null;
        },
      },
      inputList: {
        type: Array,
        default: null,
      },
  },
  emits: ["add-place", "add-person", "close"],
  data() {
    return {
      form: {},
      textLength: 0,
      loading: false,
      notesList: [],
      selected: null,
      existingNote: null,
      noteIdToDelete: null,
      dynamicTitle: null
    };
  },
  computed: {
    isValid() {
      console.log("isValid", !!this.form && !!this.form.content && this.form.content.length > 1)
      return !!this.form && !!this.form.content && this.form.content.length > 1;
    },
  },
  mounted() {
    // check if triggered from notes list (this.inputData.note) or existing note in editor (this.inputData.formats.note) :
    if (this.inputData && !this.inputList) {
      if (this.inputData.note ? this.inputData.note : false || this.inputData.formats.note ? this.inputData.formats.note : false) {
        if (this.inputData.note) {
          console.log("NoteForm mounted inputData : ", this.inputData)
          this.form = {...this.inputData.note}
        } else {
          console.log("NoteForm mounted inputData (existing note) : ", this.inputData)
          // retrieve note if from inputData
          this.form.id = parseInt(this.inputData.formats.note.id);
          // retrieve note content from store
          console.log("mounted this.form.id : ", this.form.id)
          let existingNote = this.$store.state.document.notes.filter((note) => parseInt(note.id) === parseInt(this.form.id))[0];
          console.log("existingNote : ", existingNote);
          this.form.content = existingNote.content;
        }
      }
    } else {
      if (this.inputList.length) {
        console.log("NoteForm mounted inputList : ", this.inputList)
        this.notesList = this.inputList
        if (this.inputData && this.inputData.selected) {
          this.existingNote = this.inputData.selected;
          this.selected = this.inputData.selected
        }
      }
    }
  },
  watch: {
    async selected() {
      if (this.selected) {
        console.log("this.selected", this.selected)
      }
      if (this.selected.item) {
        console.log("this.selected.item", this.selected.item)
      }
      this.selectedNote = null;
    }
  },
  methods: {
    ...mapState("document", ["document"]),
    selectionChanged(evt) {
      this.noteId = evt.item;
      this.selectedNote = evt.index;
      this.selected = null;
      console.log("selectionChanged", evt, this.noteId, this.selectedNote)
    },
    submitAction() {
      this.loading = true;
      const action = this.form && this.form.id ? "document/updateNote" : "document/addNote";
      console.log("submitAction : action / this.form", action, this.form)
      //this.$store.dispatch(action, this.form).then((storeNote) => {
        if (action === "document/addNote") {
          this.$store.dispatch(action, this.form).then((storeNote) => {
            console.log("NoteForm / submitAction / addNote / response", storeNote);
            let noteIndex = this.$store.state.document.notes.findIndex(n => n.id === storeNote.id) + 1;
            console.log("NoteForm / submitAction / addNote / noteIndex", noteIndex)
            this.inputData.insertTagCallback({id: storeNote.id, index: noteIndex});
          })
        } else if (action === "document/updateNote") {
          this.$store.dispatch(action, this.form).then((storeNote) => {
            console.log("NoteForm / submitAction / Updated Note / response", storeNote);
            let existingNote = storeNote;
            this.form.content = existingNote.content;
          })
        }
        this.$emit("close");
      //});
    },
    linkAction() {
      this.loading = true;
      if (this.existingNote && this.selected && this.existingNote !== this.selected) {
        let storeNoteToUpdate = this.$store.state.document.notes.filter(n => n.id === this.existingNote.id)[0];
        if (storeNoteToUpdate.occurences && storeNoteToUpdate.occurences > 1) {
          storeNoteToUpdate.occurences -= 1;
          console.log("Link change Action : storeNoteToUpdate decrement", storeNoteToUpdate)
          this.$store.dispatch("document/updateNote", storeNoteToUpdate).then((storeNote) => {
          console.log("NoteForm / Link change / Updated Note", storeNote);
          })
          //this.inputData.removeTagCallback();
          this.cancelAction();
        } else if (storeNoteToUpdate.occurences && storeNoteToUpdate.occurences === 1) {
          console.log("WARNING, last occurrence of Note", storeNoteToUpdate.id)
          this.noteIdToDelete = storeNoteToUpdate.id;
        }
      }
      if (this.selected && this.selected.id) {
        console.log("linkAction : this.selected", this.selected)
        this.selected.occurences += 1
        console.log("linkAction : this.selected incremented occurrence", this.selected)
        this.$store.dispatch("document/updateNote", this.selected).then((storeNote) => {
          console.log("NoteForm / linkAction / Update Note", storeNote);
          let noteIndex = this.$store.state.document.notes.findIndex(n => n.id === storeNote.id) +1;
          console.log("NoteForm / linkAction / addNote / noteIndex", noteIndex)
          this.inputData.insertTagCallback({id: storeNote.id, index: noteIndex});
          let existingNote = storeNote.content;
        }),
      this.$emit("close")
      }
    },
    cancelAction() {
      this.$emit("close");
    },
    deleteAction(noteId) {
      console.log("deleteAction : noteId", noteId)
      let storeNoteToUpdate = this.$store.state.document.notes.filter(n => n.id === noteId)[0];
      console.log("deleteAction : found storeNoteToUpdate", storeNoteToUpdate)
      if (storeNoteToUpdate.occurences && storeNoteToUpdate.occurences > 1) {
        storeNoteToUpdate.occurences -= 1;
        console.log("deleteAction : storeNoteToUpdate decrement", storeNoteToUpdate)
        this.$store.dispatch("document/updateNote", storeNoteToUpdate).then((storeNote) => {
        console.log("NoteForm / deleteAction / Updated Note", storeNote);
        })
        this.inputData.removeTagCallback();
        this.cancelAction();
      } else if (storeNoteToUpdate.occurences && storeNoteToUpdate.occurences === 1) {
        console.log("WARNING, last occurrence of Note", storeNoteToUpdate.id)
        this.noteIdToDelete = storeNoteToUpdate.id;
      }
    },
    confirmNoteDelete(noteIdToDelete) {
      console.log("confirmNoteDelete(noteId)", noteIdToDelete)
      this.$store.dispatch("document/removeNote", noteIdToDelete).then((noteIdToDelete) => {
        this.inputData.removeTagCallback();
        //this.removeNoteFromDocument(noteIdToDelete);
        //this.removeNoteFromWitnesses(noteIdToDelete);
        this.cancelNoteDelete();
        this.cancelAction();
      });
    },
    cancelNoteDelete() {
      this.noteIdToDelete = null;
    },
    addPlace(evt, source) {
      this.$emit("add-place", { ...evt, source });
    },
    addPerson(evt, source) {
      this.$emit("add-person", { ...evt, source });
    },
  },
};
</script>

<style lang="scss" scoped>
@import "@/assets/sass/main.scss";

.note-form {
  overflow: visible;
  padding-bottom: 20px;

  header {
    background-color: #CB2158;
    border: none;
    border-radius: 5px;
    padding: 3px 20px;
    margin-bottom: 10px !important;

    h1 {
      padding: 0;
      font-family: $family-apptitle;
      font-size: 30px;
      color: #FFFFFF;
      font-weight: 200;
      letter-spacing: 0;
      text-transform: none;
    }
  }

  .editor {
    background-color: #FFFFFF;
    border-top-left-radius: 5px;
    border-top-right-radius: 5px;
    padding: 20px;
  }

  .buttons {
    display: flex;
    justify-content: end;
    background-color: #FFFFFF;
    padding: 20px;
    border-bottom-left-radius: 5px;
    border-bottom-right-radius: 5px;

    .button {
      background-color: #CB2158;
    }
  }
}
</style>
