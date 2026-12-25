import type { CanvasDiagram } from "@devidian/shared";

// What a new diagram starts with.
export const STARTERS: Record<CanvasDiagram, string> = {
  flow: `title Bug report

Report [shape: oval, icon: bug, color: red]
Can we repeat it? [shape: diamond, color: yellow]
Ask for more [icon: message-circle]
Fix {
  Write a test [icon: flask-conical]
  Change the code [icon: code]
}
Done [shape: oval, icon: check, color: green]

Report > Can we repeat it?
Can we repeat it? > Write a test: yes
Can we repeat it? > Ask for more: no
Ask for more > Report
Write a test > Change the code > Done`,
  architecture: `title Web app

Browser [icon: monitor]
Phone [icon: smartphone]
Server {
  Api [icon: server, color: blue]
  Jobs [icon: clock, color: purple]
}
Data {
  Database [icon: database, color: green]
  Files [icon: folder, color: yellow]
}

Browser, Phone > Api
Api > Database, Files
Api --> Jobs: later
Jobs > Database`,
  entities: `title Projects

people [icon: user, color: blue] {
  id uuid pk
  name text
  team_id uuid fk
}
teams [icon: users, color: green] {
  id uuid pk
  name text
}
tasks [icon: square-check, color: purple] {
  id uuid pk
  title text
  assignee_id uuid fk
}

people.team_id > teams.id
tasks.assignee_id > people.id`,
  sequence: `title Signing in

Person [icon: user, color: blue] > App [icon: monitor]: Email and password
App > Server [icon: server, color: purple]: Sign in
activate Server
Server > Server: Check the password
alt [label: it is right, color: green] {
  Server --> App: Session
  App --> Person: Welcome
}
else [label: it is wrong, color: red] {
  Server --> App: Refused
  App --> Person: Try again
}
deactivate Server`,
  process: `title Time off

Team {
  Employee {
    Need a break [type: event, icon: sun]
    Ask for days [icon: calendar]
    Go on holiday [type: event, icon: plane]
  }
  Manager {
    Look at the planning [icon: search]
    Possible? [type: gateway]
  }
}

Need a break > Ask for days > Look at the planning > Possible?
Possible? > Go on holiday: yes
Possible? > Ask for days: no`,
};
