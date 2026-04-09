Kanban Board with Real-Time Updates
Goal: A Trello-like task board with drag-and-drop, role-based features, and live sync.
 Estimated Time: 3–4 days
Requirements:
Board View


Columns: “To Do”, “In Progress”, “Done”


Cards with title, description, assignee, due date


Add/edit/delete cards


Drag & Drop


Move cards between columns using react-beautiful-dnd or similar


Update backend state after drop


API Layer


DB Set ups (Mongo Preferred) NodeJS/Nest JS Implementation.


GET, POST, PUT, DELETE endpoints.
Should have test cases in Jest for all APIs


Real-Time Updates


Simulate WebSocket (Pusher / Socket.IO or polling) to sync board across multiple clients


Role-based Access


“Viewer” can only see


“Editor” can create/update tasks


Role stored in context


Should Have


Optimistic UI updates on drag/drop


Dark/light mode toggle


Unit tests for at least the DnD handler


Performance: memoization & virtualization for large boards


Deliverables:
GitHub repo with commits showing progress


README with architecture & decisions explained


Live deployment
