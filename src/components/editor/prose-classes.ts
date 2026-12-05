/**
 * Document typography, scoped to the ProseMirror root (no typography plugin is installed).
 * Shared by the editor and every read-only renderer so a document looks identical everywhere.
 */
export const PROSE_CLASSES = [
  "min-h-[60vh] px-6 py-8 sm:px-12 sm:py-10 text-[1.0625rem] leading-7 text-foreground outline-none",
  "[&>*:first-child]:mt-0",
  "[&_p]:my-3",
  "[&_h1]:mt-8 [&_h1]:mb-3 [&_h1]:text-3xl [&_h1]:font-semibold [&_h1]:leading-tight [&_h1]:tracking-tight",
  "[&_h2]:mt-6 [&_h2]:mb-2 [&_h2]:text-2xl [&_h2]:font-semibold [&_h2]:leading-snug",
  "[&_ul]:my-3 [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:my-3 [&_ol]:list-decimal [&_ol]:pl-6",
  "[&_li]:my-1 [&_li>p]:my-0 [&_li::marker]:text-muted-foreground",
  "[&_strong]:font-semibold [&_u]:underline-offset-2 [&_s]:text-muted-foreground",
  "[&_a]:text-primary [&_a]:underline [&_a]:underline-offset-2",
  "[&_blockquote]:my-4 [&_blockquote]:rounded-r-md [&_blockquote]:border-l-4 [&_blockquote]:border-primary/40 [&_blockquote]:bg-muted/40 [&_blockquote]:py-1 [&_blockquote]:pr-3 [&_blockquote]:pl-4 [&_blockquote]:text-muted-foreground [&_blockquote]:italic [&_blockquote_p]:my-2",
  "[&_code]:rounded [&_code]:border [&_code]:border-border [&_code]:bg-muted [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-[0.875em] [&_code]:text-foreground [&_code]:not-italic",
  "[&_pre]:my-4 [&_pre]:max-w-full [&_pre]:overflow-x-auto [&_pre]:rounded-lg [&_pre]:border [&_pre]:border-border [&_pre]:bg-muted [&_pre]:p-4 [&_pre]:font-mono [&_pre]:text-sm [&_pre]:leading-6 [&_pre]:whitespace-pre [&_pre_code]:border-0 [&_pre_code]:bg-transparent [&_pre_code]:p-0 [&_pre_code]:text-[1em]",
  "[&_hr]:my-8 [&_hr]:border-0 [&_hr]:border-t [&_hr]:border-border [&_hr.ProseMirror-selectednode]:border-primary",
  // Highlight: a soft yellow that keeps the text colour (incl. palette colours) legible in both themes.
  "[&_mark]:rounded-sm [&_mark]:bg-yellow-200/70 [&_mark]:px-0.5 [&_mark]:text-inherit dark:[&_mark]:bg-yellow-500/30",
  // Checklists (TaskList/TaskItem): <ul data-type="taskList"><li> (Tiptap v3 renders NO data-type on the li — target it via the ul)<label><input/></label><div>…</div></li>.
  // The attribute selectors out-rank the generic ul rules above, so no bullets/indent leak in.
  "[&_ul[data-type=taskList]]:list-none [&_ul[data-type=taskList]]:pl-0.5",
  "[&_ul[data-type=taskList]>li]:flex [&_ul[data-type=taskList]>li]:items-start [&_ul[data-type=taskList]>li]:gap-2",
  "[&_ul[data-type=taskList]>li>label]:mt-1.5 [&_ul[data-type=taskList]>li>label]:flex [&_ul[data-type=taskList]>li>label]:shrink-0 [&_ul[data-type=taskList]>li>label]:select-none",
  "[&_ul[data-type=taskList]>li_input]:size-4 [&_ul[data-type=taskList]>li_input]:cursor-pointer [&_ul[data-type=taskList]>li_input]:accent-primary",
  "[&_ul[data-type=taskList]>li>div]:min-w-0 [&_ul[data-type=taskList]>li>div]:flex-1 [&_ul[data-type=taskList]>li>div>p]:my-0",
  "[&_ul[data-type=taskList]>li[data-checked=true]>div]:text-muted-foreground [&_ul[data-type=taskList]>li[data-checked=true]>div]:line-through",
  // Read-only views (versions, public link, viewers): TaskItem already reverts clicks when the
  // editor isn't editable; this also removes the affordance so it doesn't look clickable.
  "[&[contenteditable=false]_ul[data-type=taskList]>li_input]:pointer-events-none [&[contenteditable=false]_ul[data-type=taskList]>li_input]:cursor-default",
].join(" ");
