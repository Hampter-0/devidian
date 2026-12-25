import type { CanvasDiagram } from "@devidian/shared";

export interface DiagramExample {
  name: string;
  diagram: CanvasDiagram;
  code: string;
}

export const EXAMPLES: DiagramExample[] = [
  {
    name: "Release",
    diagram: "flow",
    code: `title Release
direction right

Merge [shape: oval, icon: git-merge]
Checks pass? [shape: diamond, color: yellow]
Build [icon: package]
Staging [icon: flask-conical, color: blue]
Approved? [shape: diamond, color: yellow]
Live [shape: oval, icon: rocket, color: green]
Fix it [icon: wrench, color: red]

Merge > Checks pass?
Checks pass? > Build: yes
Checks pass? > Fix it: no
Build > Staging > Approved?
Approved? > Live: yes
Approved? > Fix it: no`,
  },
  {
    name: "Incident",
    diagram: "flow",
    code: `title Incident

Alert [shape: oval, icon: siren, color: red]
Users notice? [shape: diamond, color: yellow]
Respond {
  Call the team [icon: phone]
  Update the status page [icon: megaphone]
  Roll back [icon: undo-2]
}
Make a task [icon: square-check]
Look back [shape: document, color: purple]

Alert > Users notice?
Users notice? > Call the team: yes
Users notice? > Make a task: no
Call the team > Update the status page, Roll back
Roll back > Look back`,
  },
  {
    name: "Code review",
    diagram: "flow",
    code: `title Code review

Open a pull request [icon: git-pull-request, shape: oval]
Review [icon: eye]
Changes needed? [shape: diamond, color: yellow]
Change it [icon: pencil]
Merge [icon: git-merge, shape: oval, color: green]

Open a pull request > Review > Changes needed?
Changes needed? > Change it: yes
Change it --> Review
Changes needed? > Merge: no`,
  },
  {
    name: "New user",
    diagram: "flow",
    code: `title New user

Invited [shape: oval, icon: mail]
Account {
  Pick a password [icon: lock]
  Confirm email [icon: mail-check]
}
In a team? [shape: diamond, color: yellow]
Join a team [icon: users]
First task [shape: oval, icon: flag, color: green]

Invited > Pick a password > Confirm email > In a team?
In a team? > First task: yes
In a team? > Join a team: no
Join a team > First task`,
  },
  {
    name: "Decision",
    diagram: "flow",
    code: `title Build or buy

Need [shape: oval]
Core of the product? [shape: diamond, color: yellow]
Good one for sale? [shape: diamond, color: yellow]
Build [color: purple, icon: hammer]
Buy [color: green, icon: shopping-cart]

Need > Core of the product?
Core of the product? > Build: yes
Core of the product? > Good one for sale?: no
Good one for sale? > Buy: yes
Good one for sale? > Build: no`,
  },
  {
    name: "Three layers",
    diagram: "architecture",
    code: `title Three layers

Visitors [icon: users]
Front {
  Balancer [icon: split, color: blue]
  Web 1 [icon: app-window]
  Web 2 [icon: app-window]
}
Middle {
  Api 1 [icon: server, color: purple]
  Api 2 [icon: server, color: purple]
}
Back {
  Main database [icon: database, color: green]
  Copy [icon: database, color: gray]
}

Visitors > Balancer > Web 1, Web 2
Web 1 > Api 1
Web 2 > Api 2
Api 1, Api 2 > Main database
Main database --> Copy: every second`,
  },
  {
    name: "Events",
    diagram: "architecture",
    code: `title Events

Shop [icon: shopping-cart, color: blue]
Queue [icon: layers, color: orange]
Services {
  Mail [icon: mail]
  Stock [icon: package]
  Invoices [icon: receipt]
}
Reports [icon: chart-column, color: green]

Shop > Queue: order placed
Queue > Mail, Stock, Invoices
Stock, Invoices --> Reports`,
  },
  {
    name: "Pipeline",
    diagram: "architecture",
    code: `title Build pipeline

Developer [icon: user]
Repository [icon: git-branch, color: orange]
Pipeline {
  Lint [icon: list-checks]
  Test [icon: flask-conical]
  Build [icon: container, color: blue]
}
Registry [icon: archive]
Servers {
  Staging [icon: server]
  Production [icon: server, color: green]
}

Developer > Repository > Lint, Test
Lint, Test > Build > Registry
Registry > Staging
Staging --> Production: approved`,
  },
  {
    name: "Own server",
    diagram: "architecture",
    code: `title Own server

Internet [icon: globe]
Server {
  Proxy [icon: shield, color: blue]
  Containers {
    App [icon: container, color: purple]
    Database [icon: database, color: green]
  }
  Backups [icon: hard-drive]
}

Internet > Proxy: https
Proxy > App > Database
Database --> Backups: every night`,
  },
  {
    name: "Webshop",
    diagram: "entities",
    code: `title Webshop

customers [icon: user, color: blue] {
  id uuid pk
  email text unique
}
orders [icon: receipt, color: purple] {
  id uuid pk
  customer_id uuid fk
  placed_at timestamp
}
order_lines [icon: list] {
  order_id uuid fk
  product_id uuid fk
  amount integer
}
products [icon: package, color: green] {
  id uuid pk
  name text
  price decimal(10,2)
}

orders.customer_id > customers.id
order_lines.order_id > orders.id
order_lines.product_id > products.id`,
  },
  {
    name: "Blog",
    diagram: "entities",
    code: `title Blog
notation crows-foot

authors [icon: user, color: blue] {
  id uuid pk
  name text
}
posts [icon: file-text, color: purple] {
  id uuid pk
  author_id uuid fk
  title text
  published boolean
}
comments [icon: message-square] {
  id uuid pk
  post_id uuid fk
  text text
}
tags [icon: tag, color: green] {
  id uuid pk
  name text unique
}

posts.author_id > authors.id
comments.post_id > posts.id
posts <> tags`,
  },
  {
    name: "Rights",
    diagram: "entities",
    code: `title Who may do what

users [icon: user, color: blue] {
  id uuid pk
  email text unique
}
members [icon: users] {
  user_id uuid fk
  workspace_id uuid fk
  role_id uuid fk
}
roles [icon: shield, color: orange] {
  id uuid pk
  name text
}
workspaces [icon: building, color: purple] {
  id uuid pk
  name text
}

members.user_id > users.id
members.role_id > roles.id
members.workspace_id > workspaces.id`,
  },
  {
    name: "Payment",
    diagram: "sequence",
    code: `title Payment
autoNumber on

Customer [icon: user, color: blue] > Shop [icon: shopping-cart]: Place the order
Shop > Bank [icon: landmark, color: green]: Ask for the money
Bank > Customer: Approve?
opt [label: more than 100 euros] {
  Bank > Customer: Send a code
  Customer > Bank: The code
}
Bank --> Shop: Paid
Shop --> Customer: Thank you`,
  },
  {
    name: "Sign in with another app",
    diagram: "sequence",
    code: `title Sign in with another app

Person [icon: user, color: blue] > App [icon: app-window]: Sign in
App > Person: Go to the other app
Person > Accounts [icon: key-round, color: orange]: Email and password
Accounts --> Person: A code
Person > App: The code
App > Accounts: Trade the code
activate Accounts
Accounts --> App: A token
deactivate Accounts
App --> Person: You are in`,
  },
  {
    name: "Job in the background",
    diagram: "sequence",
    code: `title Job in the background

Page [icon: monitor, color: blue] > Api [icon: server]: Make a report
Api > Queue [icon: layers, color: orange]: New job
Api --> Page: Number of the job
par [label: working on it] {
  Queue > Worker [icon: cpu, color: purple]: The job
  activate Worker
  Worker > Worker: Make the file
  Worker --> Queue: Done
  deactivate Worker
}
and [label: meanwhile] {
  loop [label: every 5 seconds] {
    Page > Api: Is it done?
  }
}
Api --> Page: The report`,
  },
  {
    name: "Order",
    diagram: "process",
    code: `title Order

Customer [color: blue] {
  Place the order [type: event, icon: shopping-cart]
  Get the parcel [type: event, icon: package]
}
Shop [color: purple] {
  Sales {
    Check the order [icon: list-checks]
    In stock? [type: gateway]
  }
  Warehouse {
    Order more [icon: truck]
    Pack it [icon: box]
    Send it [icon: send]
  }
}

Place the order > Check the order > In stock?
In stock? > Pack it: yes
In stock? > Order more: no
Order more > Pack it > Send it > Get the parcel`,
  },
  {
    name: "Hiring",
    diagram: "process",
    code: `title Hiring
layout sequential

Company {
  Team {
    New role [type: event, icon: flag]
    Talk [icon: message-circle]
    A match? [type: gateway]
  }
  People {
    Place the advert [icon: megaphone]
    Pick letters [icon: mail]
    Make an offer [icon: file-text]
    Welcome [type: event, icon: party-popper]
  }
}

New role > Place the advert > Pick letters > Talk > A match?
A match? > Make an offer: yes
A match? > Pick letters: no
Make an offer > Welcome`,
  },
  {
    name: "Support",
    diagram: "process",
    code: `title Support

Customer [color: blue] {
  Has a question [type: event, icon: circle-question-mark]
  Gets an answer [type: event, icon: check]
}
Company [color: green] {
  Support {
    Read it [icon: inbox]
    Known answer? [type: gateway]
    Write back [icon: send]
  }
  Developers {
    Look into it [icon: bug]
    Solve it [icon: wrench]
  }
}

Has a question > Read it > Known answer?
Known answer? > Write back: yes
Known answer? > Look into it: no
Look into it > Solve it > Write back > Gets an answer`,
  },
];
