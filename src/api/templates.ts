/** Plantillas de lista del hogar. Escrituras sin `await`: la interfaz no espera a la red. */
import { collection, deleteDoc, doc, onSnapshot, setDoc, updateDoc } from 'firebase/firestore'
import { sanitizeTemplateItems, type Template, type TemplateItem } from '../domain/templates'
import { db } from '../lib/firebase'
import { fireAndForget } from './errors'

const ref = (hid: string, id: string) => doc(db, 'households', hid, 'templates', id)

export function subscribeTemplates(
  hid: string,
  onData: (templates: Template[]) => void,
): () => void {
  return onSnapshot(
    collection(db, 'households', hid, 'templates'),
    (snap) =>
      onData(
        snap.docs
          .map((d) => {
            const data = d.data()
            return {
              id: d.id,
              name: typeof data.name === 'string' ? data.name : 'Plantilla',
              items: sanitizeTemplateItems(data.items),
            }
          })
          .filter((t) => t.items.length > 0)
          .sort((a, b) => a.name.localeCompare(b.name, 'es', { sensitivity: 'base' })),
      ),
    (error) => console.error('plantillas:', error),
  )
}

/** Guarda una plantilla nueva y devuelve su id al instante. */
export function saveTemplate(hid: string, name: string, items: readonly TemplateItem[]): string {
  const created = doc(collection(db, 'households', hid, 'templates'))
  fireAndForget(setDoc(created, { name, items: [...items] }), 'la plantilla')
  return created.id
}

export function renameTemplate(hid: string, id: string, name: string): void {
  fireAndForget(updateDoc(ref(hid, id), { name }), 'la plantilla')
}

export function deleteTemplate(hid: string, id: string): void {
  fireAndForget(deleteDoc(ref(hid, id)), 'borrar la plantilla')
}
