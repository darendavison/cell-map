# Cell Map

A view-only, zoomable cell biology map built with React, TypeScript, Vite, and React Flow v12.

## Run

```sh
npm install
npm run dev
```

Open the URL Vite prints. Use the mouse wheel or React Flow controls to zoom, drag the canvas to pan, and select **Open sub-board** on a card to drill down. The breadcrumb and Back button return to broader views. Run `npm run build` for a production build.

## Data model

`src/data/domain.json` is the source of truth for all biology content. Its `nodes` contain stable IDs, hierarchy (`parentId`), labels, summaries, instance settings, and the mechanism template's parts table. Its `edges` use the types `part_of`, `activates`, `inhibits`, `occurs_in`, and `instance_of`. Biological labels and relationships are never defined in components.

`src/data/layout.json` contains only `x`, `y`, `width`, and `height` for each stable node ID. Change it to rearrange cards without changing biological facts. Every domain node needs one matching layout entry.

`src/App.tsx` derives each board from a selected node and its direct children. The overview shows the root and three germ layers. Open Endoderm, then Hepatocyte, to see both zone instances beside their shared HIF template. Open the template to see its parts and mechanism edges. React Flow supplies pan, zoom, connectors, and the minimap; the app does not save edits.

To update content, edit `domain.json`. For example, changing the Endoderm `label` updates the overview card and breadcrumb through Vite hot reload, with no component change.
