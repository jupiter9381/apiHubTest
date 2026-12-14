# APIHub

APIHub is a small catalog for Datavane APIs. It starts with 21 APIs and 117 endpoints from [data/apis.json](data/apis.json). Use it to find an API, read its endpoints, and keep its catalog entry up to date.

## Run locally

1. Install Node.js 22.18 or later with npm.
2. Open a terminal in the project folder and run these commands.

   ```sh
   npm ci
   npm run dev
   ```

3. Open [http://localhost:3000](http://localhost:3000).

On Windows PowerShell, use `npm.cmd ci` and `npm.cmd run dev` if PowerShell blocks `npm`. Press `Ctrl+C` to stop the app.

### Optional environment setting

APIHub runs with its built-in settings. It saves edits to `data/catalog.json` by default.

To use a different saved file, copy [.env.example](.env.example) to `.env.local` beside `package.json`. Uncomment `APIHUB_DATA_FILE` and set it to a JSON file in an existing folder. Use a separate file from `data/apis.json`, which holds the supplied data. Relative paths start from the project folder. Restart the app to use the new path. Git ignores `.env.local`.

## Use the catalog

- Type `job` in the search box to find APIs that mention jobs. Use the category filter to narrow the list and the sort menu to change the name order.
- Select an API name to see its description, visibility, and endpoints. Each endpoint shows an HTTP method, a path, and a short summary. Select **Download Markdown** to save those details as a `.md` file.
- Select **Add API** to create an entry. Fill in its name, category, and description. You can add endpoints now or later.
- Open an entry and choose **Edit API** to change it. Choose **Delete API** and confirm to remove the entry from the catalog.

## How it works

APIHub uses Next.js, React, and TypeScript. Next.js runs on Node.js and renders the API list when you open the page. The browser handles search, sorting, and category filters. It calls the REST API to open a full record or save a change. The server checks each change before saving it.

The server reads `data/apis.json` until you make a change. By default it saves changes to `data/catalog.json` and reads that file on the next request. Each save writes a temporary file before replacing the catalog. To reset the catalog, stop the app, delete the saved file, and start the app again. This clears local edits.

## REST API

| Request | What it does |
| --- | --- |
| `GET /api/apis` | Lists APIs with a count of their endpoints. |
| `GET /api/apis/:id` | Returns one API and all its endpoints as JSON. |
| `GET /api/apis/:id/markdown` | Returns the same API details as Markdown. |
| `POST /api/apis` | Adds an API and returns its new ID. |
| `PUT /api/apis/:id` | Replaces the saved details of an API and keeps its ID. |
| `DELETE /api/apis/:id` | Removes an API from the catalog. |

Try [Job Execution as JSON](http://localhost:3000/api/apis/job-execution) when the app is running. To add or edit an API, send JSON with `name`, `category`, `description`, `internal` (true or false), and `endpoints`. An endpoint has a `method`, a `path` that starts with `/`, and a `summary`. Use `[]` for an API with no endpoints. Bad input returns `400`. An unknown API ID returns `404`.

## Where to make changes

| File | What it does |
| --- | --- |
| [app/page.tsx](app/page.tsx) | Reads the catalog on the server and sends the first list to the browser. |
| [src/App.tsx](src/App.tsx) | Handles search, filters, sorting, and opening the forms. |
| [src/ApiForm.tsx](src/ApiForm.tsx) | Shows the form used to add and edit entries. |
| [src/api-client.ts](src/api-client.ts) | Sends requests from React to the REST API. |
| [app/api/apis](app/api/apis) | Defines the REST routes in Next.js. |
| [server/catalog.ts](server/catalog.ts) | Reads and saves the catalog. |
| [server/api-input.ts](server/api-input.ts) | Checks input before the server saves it. |
| [server/api-markdown.ts](server/api-markdown.ts) | Makes a Markdown document from an API record. |

## Tests and build

```sh
npm test
npm run build
```

The tests call the REST handlers with request objects and read their responses. They check the starting data, add/edit/delete, saving to disk, bad input, two requests arriving together, and Markdown after an edit. The tests save to temporary files.

The build checks TypeScript and creates the files needed to serve the app. Stop the dev server and run `npm start` to serve the built app on the same port.

## Choices and trade-offs

| Choice | Why and what to know |
| --- | --- |
| Render the first list on the server. | The page opens with the current catalog. Each visit reads the file, and the REST API uses the same file for edits. |
| Save the catalog in a JSON file. | Setup stays small. One server process writes the whole file for each change. |
| Search and sort in the browser. | The list is small. The browser loads every API summary before it can filter the list. Search looks at the name, category, and description. |
| Let people type a category or pick a suggestion. | Adding a category is easy. Spelling and capital letters can create separate categories. |
| Allow an API to have zero endpoints. | People can start an entry before they have the endpoint details. Each method and path pair must be unique within that API. |
| Give each new API a stable ID. | The link still works after a rename. New IDs are longer than the IDs in the starting file. |
| Use visibility as a catalog label. | Both Public and Internal entries are available to people who can open the local app. |
| Save the whole record when someone edits it. | The API details and endpoints update together. If two tabs edit the same entry, the last save wins. |
| Generate Markdown from the saved API record. | The app and the download show the same details. Edit the entry in the catalog to update the next download. |
