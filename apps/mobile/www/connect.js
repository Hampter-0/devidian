const { nativePromise, nativeCallback } = window.Capacitor;
const form = document.querySelector("form");
const button = document.querySelector("button");
const problem = document.querySelector("[role=alert]");

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  button.disabled = true;
  button.textContent = "Connecting…";
  problem.hidden = true;
  try {
    const address = form.elements.namedItem("address").value;
    // The app starts again with the server when this works.
    await nativePromise("Devidian", "connect", { address });
  } catch (error) {
    problem.textContent = error.message;
    problem.hidden = false;
    button.disabled = false;
    button.textContent = "Connect";
  }
});

nativeCallback("App", "addListener", { eventName: "backButton" }, () => {
  void nativePromise("App", "minimizeApp", {});
});
