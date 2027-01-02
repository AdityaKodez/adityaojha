## Usage

```tsx
import { Bookshelf, type BookshelfBook } from "@/components/ui/bookshelf";

const books: BookshelfBook[] = [
  {
    id: "design-notes",
    title: "Design notes",
    author: "Maya Chen",
    cover: {
      src: "/books/design-notes.svg",
      width: 600,
      height: 900,
      alt: "Design notes by Maya Chen, blue cover",
    },
    spine: { src: "/books/design-notes-spine.svg", height: 260, width: 36 },
  },
];

export function ReadingList() {
  return <Bookshelf books={books} defaultBookId="design-notes" />;
}
```

Supply your own cover and spine images at the paths in your data. The example paths are placeholders; the portfolio's book artwork is not bundled with the component. Images use standard browser loading, so no Next.js image loader, remote domain configuration, font, or provider is required. SVG, PNG, WebP, and JPEG artwork work.

The component ships with its CSS module and needs no animation library. Keep both files when copying the source manually. The registry installs them together.

## Props

The component exports `BookshelfProps` and `BookshelfBook` for typed wrappers and collections.

| Prop | Type | Default | Notes |
| --- | --- | --- | --- |
| `books` | `readonly BookshelfBook[]` | required | Books render in the supplied order. Filter and sort your collection before passing it. |
| `defaultBookId` | `string \| null` | `null` | Initially open book. Unknown IDs start with all books closed. This is an initial value, not a controlled selection. |
| `label` | `string` | `"Bookshelf"` | Accessible label for the shelf. |
| `emptyMessage` | `string` | `"More books will find their way here."` | Text rendered for an empty collection. |
| `coverUnavailableMessage` | `string` | `"Cover unavailable"` | Fallback text shown with title and author if a cover fails to load. |
| `liftAmount` | `number` | `10` | Closed-book hover lift in pixels, clamped to 0 through 20. Nonfinite values use 10. |
| `revealOnScroll` | `boolean` | `false` | Once-only 28px rise and fade for the whole shelf. Intended for shelves below the fold. |
| `align` | `"center" \| "start"` | `"center"` | Row alignment. `"start"` lines the first spine up with the content edge. |
| `showDetails` | `boolean` | `false` | Shows the open book's title, author and `note` under the shelf. Updates when another spine is picked. |
| `detailsHint` | `string` | `"Pick a spine to open a book."` | Text under the shelf while no book is open. Only used with `showDetails`. |
| `className` | `string` | - | Extra classes for the root. The shelf has no section border or heading. |

## Book fields

| Field | Type | Default | Notes |
| --- | --- | --- | --- |
| `id` | `string` | required | Unique, stable identifier for selection and React keys. |
| `title` | `string` | required | Book title, included in the button's accessible label. |
| `author` | `string` | required | Author name, included in the button's accessible label. |
| `cover` | `{ src: string; width: number; height: number; alt: string }` | required | Cover artwork and positive intrinsic dimensions. Their ratio determines the book's depth and open width. |
| `spine` | `{ src: string; height: number; width: number }` | required | Spine artwork and positive display dimensions in pixels. Height sets the book's height; width sets its thickness. The art's left edge colours the back cover. |
| `note` | `string` | - | One line shown under the shelf while the book is open, when `showDetails` is on. |

Use trusted image URLs and positive, finite dimensions. Array changes update the rendered books; a selected ID absent from the current array is treated as closed. A changed cover URL retries loading after an earlier failure.

## Interaction and accessibility

Click, tap, Enter, or Space opens a book. Activate it again to close it. The left and right arrow keys, Home and End open and focus another book. A horizontal swipe, drag or trackpad scroll steps one book at a time, and vertical scrolling stays with the page. Escape or a pointer press outside the shelf closes the selection. Header controls leave the selection in place. Focusing a book alone does not open it. Buttons expose their title and author, `aria-pressed` state, and a visible focus outline.

Each book is a box built from CSS 3D transforms. Opening one pulls it forward and turns it to show the cover while its neighbours make room. Fine-pointer hover lifts a closed book. Set `liftAmount={0}` to disable hover lift. Reduced motion removes the movement, and touch disables lift automatically.

Every width keeps one continuous row. The shelf scales to its container between 80% and 130%. In narrower containers the row slides to keep the current book centred, without moving the page.

The optional scroll entrance starts once the shelf is 120px inside the bottom of the viewport. Reduced motion and no JavaScript keep the books visible. Without JavaScript, the initial cover and spines render as a static shelf.

## Styling

The CSS module uses semantic theme variables with fallback values. Page edges and shading are drawn with gradients, and each book stands on a soft contact shadow. There is no ledge or frame.

The showcase uses the library page's book collection and initial selection. Its Props panel adjusts hover lift from 0 to 20px. Reset restores the original 10px lift.
