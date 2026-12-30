import { DEFAULT_ACCENT } from "@devidian/shared";

// Of links on a dark background.
export const LIGHT_ACCENT = "#b9a2ff";

// Most mail apps read this; what has to work everywhere is on the elements themselves.
export const EMAIL_CSS = `body,
body *:not(html):not(style):not(br):not(tr):not(code) {
  box-sizing: border-box;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif,
    'Apple Color Emoji', 'Segoe UI Emoji', 'Segoe UI Symbol';
  position: relative;
}

body {
  -webkit-text-size-adjust: none;
  background-color: #ffffff;
  color: #718096;
  height: 100%;
  line-height: 1.4;
  margin: 0;
  padding: 0;
  width: 100% !important;
}

p,
ul,
ol,
blockquote {
  line-height: 1.4;
  text-align: left;
}

a {
  color: ${DEFAULT_ACCENT};
}

a img {
  border: none;
}

h1 {
  color: #3d4852;
  font-size: 18px;
  font-weight: bold;
  margin-top: 0;
  text-align: left;
}

h2 {
  font-size: 16px;
  font-weight: bold;
  margin-top: 0;
  text-align: left;
}

p {
  font-size: 16px;
  line-height: 1.5em;
  margin-top: 0;
  text-align: left;
}

p.sub {
  font-size: 12px;
}

img {
  max-width: 100%;
}

.wrapper {
  background-color: #edf2f7;
  margin: 0;
  padding: 0;
  width: 100%;
}

.content {
  margin: 0;
  padding: 0;
  width: 100%;
}

.header {
  padding: 25px 0;
  text-align: center;
}

.header a {
  color: #3d4852;
  font-size: 19px;
  font-weight: bold;
  text-decoration: none;
}

.logo {
  height: 75px;
  max-height: 75px;
}

.body {
  background-color: #edf2f7;
  border-bottom: 1px solid #edf2f7;
  border-top: 1px solid #edf2f7;
  margin: 0;
  padding: 0;
  width: 100%;
}

.inner-body {
  background-color: #ffffff;
  border-color: #e8e5ef;
  border-radius: 2px;
  border-width: 1px;
  box-shadow: 0 2px 0 rgba(0, 0, 150, 0.025), 2px 4px 0 rgba(0, 0, 150, 0.015);
  margin: 0 auto;
  padding: 0;
  width: 570px;
}

.footer {
  margin: 0 auto;
  padding: 0;
  text-align: center;
  width: 570px;
}

.content-cell {
  max-width: 100vw;
  padding: 32px;
}

.action {
  margin: 30px auto;
  padding: 0;
  text-align: center;
  width: 100%;
}

.panel {
  border-left: #2d3748 solid 4px;
  margin: 21px 0;
}

.panel-content {
  background-color: #edf2f7;
  color: #718096;
  padding: 16px;
}

.panel-content p {
  color: #718096;
}

@media (prefers-color-scheme: dark) {
  body,
  .wrapper,
  .content {
    background-color: #0f141c !important;
    color: #a0aec0 !important;
  }

  .body {
    background-color: #0f141c !important;
    border-color: #0f141c !important;
  }

  .inner-body {
    background-color: #1a202c !important;
    border-color: #2d3748 !important;
    box-shadow: none !important;
  }

  .header a,
  h1,
  h2,
  .content-cell strong {
    color: #f7fafc !important;
  }

  .content-cell p,
  .content-cell li,
  .content-cell td {
    color: #cbd5e0 !important;
  }

  .content-cell .sub,
  .footer,
  .footer td {
    color: #a0aec0 !important;
  }

  .content-cell table,
  .content-cell td,
  .content-cell div {
    border-color: #2d3748 !important;
  }

  a {
    color: ${LIGHT_ACCENT} !important;
  }

  .content-cell .sub a {
    color: #a0aec0 !important;
  }

  .button-cell,
  .button-cell .button-link {
    background-color: #edf2f7 !important;
    border-color: #edf2f7 !important;
    color: #1a202c !important;
  }

  .panel {
    border-color: #edf2f7 !important;
  }

  .panel-content,
  .panel-content p {
    background-color: #2d3748 !important;
    color: #cbd5e0 !important;
  }
}`;
