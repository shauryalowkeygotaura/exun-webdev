// This one file handles every page. Each "if" block below only runs on the
// page where that element actually exists, so the same script works everywhere.

// ---------- tiny API helper ----------
// All our backend routes live under /api and speak JSON, so one helper
// covers every call. It throws on a non-2xx status with the server's own
// error message, which lets the page code just .catch() and display it.
function api(method, path, body) {
  return fetch("/api" + path, {
    method: method,
    headers: { "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined
  }).then(function (response) {
    return response.json().then(function (data) {
      if (!response.ok) {
        throw new Error(data.error || "request failed (" + response.status + ")");
      }
      return data;
    });
  }).catch(function (err) {
    // fetch only rejects on network-level failures (server not running,
    // opened as a plain file, etc.) — give a useful hint for that case.
    if (err instanceof TypeError || err instanceof SyntaxError) {
      throw new Error("cant reach the backend... run `npm start` and open http://localhost:3000");
    }
    throw err;
  });
}

// asks the server who is logged in. resolves with the user, or null.
function whoAmI() {
  return api("GET", "/auth/me")
    .then(function (data) { return data.user; })
    .catch(function (err) {
      // "u gotta log in first" is a normal answer here, not a failure
      if (err.message.indexOf("cant reach the backend") === 0) throw err;
      return null;
    });
}

// ---------- CONTACT PAGE (login-gated message CRUD) ----------
var contactBox = document.getElementById("contactBox");

if (contactBox) {
  var contactGate = document.getElementById("contactGate");
  var contactError = document.getElementById("contactError");
  var myMessages = document.getElementById("myMessages");
  var me = null; // filled in once we know who is logged in
  var socket = null; // the live websocket connection (opened after login check)

  // open a websocket back to the same server. unlike fetch there is no
  // request/response pair — either side can send whenever it wants.
  function openSocket() {
    var proto = location.protocol === "https:" ? "wss://" : "ws://";
    socket = new WebSocket(proto + location.host);

    socket.addEventListener("message", function (event) {
      var data;
      try {
        data = JSON.parse(event.data);
      } catch (e) {
        return; // ignore anything that is not valid json
      }
      if (data.type === "note-updated") {
        // ANY tab updated a message -> the server pushed it to everyone.
        // reload the list so this page reflects it instantly.
        loadMessages();
      }
      if (data.type === "error") {
        contactError.textContent = data.error || "something went wrong over the socket";
      }
    });

    socket.addEventListener("error", function () {
      contactError.textContent = "live connection failed — is the backend running?";
    });

    socket.addEventListener("close", function () {
      // if the server restarts, fall back gracefully instead of dying quietly
      contactError.textContent = "live connection dropped — refresh the page to reconnect.";
    });
  }

  // re-fetch this user's messages and rebuild the list.
  // Built with DOM methods + textContent so message text is always treated
  // as plain data, never parsed as HTML (no XSS).
  function loadMessages() {
    api("GET", "/message/" + me.id).then(function (data) {
      myMessages.innerHTML = "";

      if (data.messages.length === 0) {
        myMessages.textContent = "nothing yet. send ur first one.";
        return;
      }

      data.messages.forEach(function (m) {
        var row = document.createElement("div");
        row.className = "message-row";

        var text = document.createElement("p");
        text.textContent = m.text;

        var meta = document.createElement("p");
        meta.className = "meta";
        meta.textContent = new Date(m.createdAt).toLocaleString();

        var editBtn = document.createElement("button");
        editBtn.className = "mini-button";
        editBtn.textContent = "edit";
        editBtn.addEventListener("click", function () {
          var newText = prompt("new version of ur message:", m.text);
          if (newText === null || newText.trim() === "") return;
          // ws branch: the update goes over the websocket instead of
          // PUT /notes/:id. no .then() — the server's "note-updated"
          // broadcast (handled in openSocket) is what refreshes the list.
          if (socket && socket.readyState === WebSocket.OPEN) {
            socket.send(JSON.stringify({ type: "update-note", id: m._id, text: newText.trim() }));
          } else {
            contactError.textContent = "live connection not open — refresh the page.";
          }
        });

        var delBtn = document.createElement("button");
        delBtn.className = "mini-button";
        delBtn.textContent = "delete";
        delBtn.addEventListener("click", function () {
          if (!confirm("delete ts message fr?")) return;
          api("DELETE", "/message/" + m._id)
            .then(loadMessages)
            .catch(function (err) { contactError.textContent = err.message; });
        });

        row.appendChild(text);
        row.appendChild(meta);
        row.appendChild(editBtn);
        row.appendChild(delBtn);
        myMessages.appendChild(row);
      });
    }).catch(function (err) {
      myMessages.textContent = err.message;
    });
  }

  // decide which section to show: the form (logged in) or the gate (not)
  whoAmI().then(function (user) {
    if (!user) {
      contactGate.hidden = false;
      return;
    }
    me = user;
    document.getElementById("sendingAs").textContent = "sending as " + me.username;
    contactBox.hidden = false;
    loadMessages();
    openSocket(); // logged in -> start the live connection
  }).catch(function (err) {
    contactGate.hidden = false;
    contactGate.querySelector("p").textContent = err.message;
  });

  document.getElementById("contactForm").addEventListener("submit", function (event) {
    event.preventDefault(); // stop the page from reloading so we can fetch instead

    var messageInput = document.getElementById("message");
    var text = messageInput.value.trim();

    if (text === "") {
      contactError.textContent = "yo, u gotta actually type something.";
      return;
    }

    api("POST", "/message", { text: text }).then(function () {
      contactError.textContent = "";
      messageInput.value = "";
      loadMessages(); // show the new message in the list right away
    }).catch(function (err) {
      contactError.textContent = err.message;
    });
  });
}

// ---------- WAITLIST PAGE (login-gated) ----------
var waitlistBox = document.getElementById("waitlistBox");

if (waitlistBox) {
  var waitlistGate = document.getElementById("waitlistGate");
  var alreadyOnBox = document.getElementById("alreadyOnBox");
  var waitError = document.getElementById("waitError");

  whoAmI().then(function (user) {
    if (!user) {
      waitlistGate.hidden = false;
      return;
    }
    // logged in -> check if they already joined
    api("GET", "/waitlist/me").then(function (data) {
      if (data.entry) {
        alreadyOnBox.hidden = false;
        document.getElementById("alreadyOnText").textContent =
          "relax " + user.username + ", ur spot is safe (joined as " + data.entry.email + ").";
      } else {
        waitlistBox.hidden = false;
        document.getElementById("waitEmail").value = user.email; // nice default
      }
    });
  }).catch(function (err) {
    waitlistGate.hidden = false;
    waitlistGate.querySelector("p").textContent = err.message;
  });

  document.getElementById("waitlistForm").addEventListener("submit", function (event) {
    event.preventDefault();

    var email = document.getElementById("waitEmail").value.trim();
    // find which radio button is selected (one always is, thanks to "checked")
    var updates = document.querySelector('input[name="updates"]:checked').value;

    if (email === "" || !email.includes("@") || !email.includes(".")) {
      waitError.textContent = "ts email looks dum, try a real one.";
      return;
    }

    api("POST", "/waitlist", { email: email, updates: updates }).then(function () {
      waitlistBox.hidden = true;
      alreadyOnBox.hidden = false;
      document.getElementById("alreadyOnText").textContent =
        "ur on the list fr! email: " + email + " · updates: " + updates;
    }).catch(function (err) {
      waitError.textContent = err.message;
    });
  });
}

// ---------- ACCOUNT PAGE (register / login / profile CRUD) ----------
var loggedOutBox = document.getElementById("loggedOutBox");

if (loggedOutBox) {
  var checking = document.getElementById("accountChecking");
  var loggedInBox = document.getElementById("loggedInBox");

  // fill the profile card + edit form with the current values
  function showProfile(user) {
    var info = document.getElementById("profileInfo");
    info.innerHTML = "";
    [
      "username: " + user.username,
      "email: " + user.email,
      "bio: " + (user.bio || "(empty, mysterious)"),
      "gender: " + (user.gender || "(not saying)")
    ].forEach(function (line) {
      var p = document.createElement("p");
      p.textContent = line;
      info.appendChild(p);
    });

    document.getElementById("editUsername").value = user.username;
    document.getElementById("editBio").value = user.bio;
    document.getElementById("editGender").value = user.gender;
  }

  whoAmI().then(function (user) {
    checking.hidden = true;
    if (user) {
      showProfile(user);
      loggedInBox.hidden = false;
    } else {
      loggedOutBox.hidden = false;
    }
  }).catch(function (err) {
    checking.querySelector("h1").textContent = "uh oh";
    checking.querySelector("p").textContent = err.message;
  });

  // CREATE account
  document.getElementById("registerForm").addEventListener("submit", function (event) {
    event.preventDefault();
    api("POST", "/auth/register", {
      username: document.getElementById("regUsername").value.trim(),
      email: document.getElementById("regEmail").value.trim(),
      password: document.getElementById("regPassword").value,
      bio: document.getElementById("regBio").value.trim(),
      gender: document.getElementById("regGender").value.trim()
    }).then(function () {
      location.reload(); // reload -> the whoAmI() check now shows the profile
    }).catch(function (err) {
      document.getElementById("registerError").textContent = err.message;
    });
  });

  // log in
  document.getElementById("loginForm").addEventListener("submit", function (event) {
    event.preventDefault();
    api("POST", "/auth/login", {
      email: document.getElementById("loginEmail").value.trim(),
      password: document.getElementById("loginPassword").value
    }).then(function () {
      location.reload();
    }).catch(function (err) {
      document.getElementById("loginError").textContent = err.message;
    });
  });

  // UPDATE profile
  document.getElementById("profileForm").addEventListener("submit", function (event) {
    event.preventDefault();
    api("PUT", "/auth/me", {
      username: document.getElementById("editUsername").value.trim(),
      bio: document.getElementById("editBio").value.trim(),
      gender: document.getElementById("editGender").value.trim()
    }).then(function (data) {
      showProfile(data.user);
      document.getElementById("profileError").textContent = "saved fr.";
    }).catch(function (err) {
      document.getElementById("profileError").textContent = err.message;
    });
  });

  // log out
  document.getElementById("logoutBtn").addEventListener("click", function () {
    api("POST", "/auth/logout").then(function () { location.reload(); });
  });

  // DELETE account (and everything it owns)
  document.getElementById("deleteBtn").addEventListener("click", function () {
    if (!confirm("delete ur whole account? messages n waitlist spot go too. ts is final.")) return;
    api("DELETE", "/auth/me").then(function () {
      location.reload();
    }).catch(function (err) {
      document.getElementById("accountError").textContent = err.message;
    });
  });
}

// ---------- TECH NEWS PAGE (Task 3: fetch from an API) ----------
// Uses the Hacker News Search API (Algolia): https://hn.algolia.com/api
// Free, no key needed. We GET a list of stories and render them as cards.
var articlesBox = document.getElementById("articles");

if (articlesBox) {

  // Turn the API's ISO timestamp into a short "x hours/days ago" string.
  // Guards against a missing/malformed date so it never prints "NaN".
  function timeAgo(iso) {
    var t = new Date(iso).getTime();
    if (isNaN(t)) return "";
    var hours = Math.floor((Date.now() - t) / 3600000);
    if (hours < 1) return "just now";
    if (hours < 24) return hours + "h ago";
    return Math.floor(hours / 24) + "d ago";
  }

  // Ask the API for stories and render them.
  //   category = which HN tag to request (front_page / story / show_hn / ask_hn)
  //   search   = optional keyword (uses the API's ?query= parameter)
  function loadNews(category, search) {
    articlesBox.innerHTML = "<p>loading... hold up</p>";

    // search endpoint = ranked by relevance; default = ranked by date.
    var base = search ? "https://hn.algolia.com/api/v1/search"
                      : "https://hn.algolia.com/api/v1/search_by_date";
    var url = base + "?tags=" + category + "&hitsPerPage=18";
    if (search) {
      url += "&query=" + encodeURIComponent(search);
    }

    fetch(url)
      .then(function (response) {
        // a non-2xx response still resolves fetch(), so check it ourselves
        if (!response.ok) {
          throw new Error("API returned status " + response.status);
        }
        return response.json();
      })
      .then(function (data) {
        articlesBox.innerHTML = ""; // clear "loading" / old results

        var hits = (data.hits || []).filter(function (h) { return h.title; });

        if (hits.length === 0) {
          articlesBox.innerHTML = "<p>no stories found... ts keyword is too niche fr. try another one.</p>";
          return;
        }

        hits.forEach(function (story) {
          // Ask HN / Show HN posts often have no external url -> link to the HN thread.
          var link = story.url || ("https://news.ycombinator.com/item?id=" + story.objectID);

          // Build the card with DOM methods. Setting .textContent and .href via
          // properties means the browser treats API text as data, never markup,
          // so a title or URL can't inject HTML or break out of an attribute.
          var card = document.createElement("div");
          card.className = "article-card";

          var body = document.createElement("div");
          body.className = "article-body";

          var h3 = document.createElement("h3");
          var a = document.createElement("a");
          a.href = link;                 // safe: assigned as a property, not parsed as HTML
          a.target = "_blank";
          a.rel = "noopener";
          a.className = "read-link";
          a.textContent = story.title;
          h3.appendChild(a);

          var meta1 = document.createElement("p");
          meta1.className = "meta";
          meta1.textContent = "▲ " + (story.points || 0) + " points · " +
            (story.num_comments || 0) + " comments · by " + (story.author || "unknown");

          var meta2 = document.createElement("p");
          meta2.className = "meta";
          meta2.textContent = timeAgo(story.created_at);

          body.appendChild(h3);
          body.appendChild(meta1);
          body.appendChild(meta2);
          card.appendChild(body);
          articlesBox.appendChild(card);
        });
      })
      .catch(function (err) {
        // runs if the internet/API fails or returns a bad status.
        // textContent (not innerHTML) so the error text is never parsed as markup.
        articlesBox.innerHTML = "";
        var p = document.createElement("p");
        p.textContent = "couldnt load stories rn (" +
          (err && err.message ? err.message : "network error") + "). ts happens, try again.";
        articlesBox.appendChild(p);
      });
  }

  var categorySelect = document.getElementById("categorySelect");
  var searchInput = document.getElementById("searchInput");

  // Read the current filter state and (re)load.
  function refresh() {
    loadNews(categorySelect.value, searchInput.value.trim());
  }

  // Load as soon as the page opens (front page, no search).
  refresh();

  // Re-fetch when the button is clicked, when Enter is pressed, or category changes.
  document.getElementById("searchBtn").addEventListener("click", refresh);
  searchInput.addEventListener("keyup", function (e) { if (e.key === "Enter") refresh(); });
  categorySelect.addEventListener("change", refresh);
}
