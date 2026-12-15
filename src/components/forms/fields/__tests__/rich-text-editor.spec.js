import RichTextEditor from '../RichTextEditor.vue'

describe('RichTextEditor', () => {
  it('ignores the selection change of an editor losing the focus (null range)', async () => {
    const editor = { getContents: vi.fn(), getFormat: vi.fn() }
    await expect(RichTextEditor.methods.onSelection.call({ editor, updateButtons: vi.fn() }, null)).resolves.not.toThrow()
    expect(editor.getContents).not.toHaveBeenCalled()
  })
})
