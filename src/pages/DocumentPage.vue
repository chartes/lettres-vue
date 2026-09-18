<template>
  <document
    class="document-page"
    :doc-id="parseInt(docId)"
  />
</template>

<script>

import Document from '../components/sections/Document'

export default {
    name: "DocumentPage",
    components: {
        Document
    },
    // la route passe ses parametres en propriete : on la declare pour qu'elle ne
    // retombe pas telle quelle sur le composant enfant
    props: {
        docId: { type: [String, Number], required: true }
    },
    methods: {
    }
}
</script>

<style scoped lang="scss">
  .document-page {
    min-height: 100%
  }
</style>