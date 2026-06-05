// This one file handles both forms. Each "if" below only runs on the page
// where that form actually exists, so the same script works everywhere.

// ---------- CONTACT FORM ----------
var contactForm = document.getElementById("contactForm");

if (contactForm) {
  contactForm.addEventListener("submit", function (event) {
    event.preventDefault(); // stop the page from reloading so we can check first

    // read what the user typed (.trim() removes blank spaces at the start/end)
    var name = document.getElementById("name").value.trim();
    var email = document.getElementById("email").value.trim();
    var message = document.getElementById("message").value.trim();
    var errorBox = document.getElementById("contactError");

    // rule 1: no field can be empty
    if (name === "" || email === "" || message === "") {
      errorBox.textContent = "Please fill in every field.";
      return;
    }

    // rule 2: the email must look like an email.
    // includes() just checks the text contains an "@" and a "."
    if (!email.includes("@") || !email.includes(".")) {
      errorBox.textContent = "Please enter a valid email address.";
      return;
    }

    // if we got here, everything is fine
    errorBox.textContent = "";
    alert("Thanks " + name + "! Your message has been sent.");
    contactForm.reset(); // clears the form
  });
}

// ---------- WAITLIST FORM ----------
var waitlistForm = document.getElementById("waitlistForm");

if (waitlistForm) {
  waitlistForm.addEventListener("submit", function (event) {
    event.preventDefault();

    var email = document.getElementById("waitEmail").value.trim();
    var errorBox = document.getElementById("waitError");

    // find which radio button is selected (one always is, thanks to "checked")
    var updates = document.querySelector('input[name="updates"]:checked').value;

    // the email still has to be valid
    if (email === "" || !email.includes("@") || !email.includes(".")) {
      errorBox.textContent = "Please enter a valid email address.";
      return;
    }

    // show the user's inputs using alert(), as the task asks
    errorBox.textContent = "";
    alert("You're on the list!\nEmail: " + email + "\nReceive updates: " + updates);
    waitlistForm.reset();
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
    articlesBox.innerHTML = "<p>Loading latest stories...</p>";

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
          articlesBox.innerHTML = "<p>No stories found. Try another keyword or category.</p>";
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
        p.textContent = "Could not load stories right now (" +
          (err && err.message ? err.message : "network error") + "). Please try again.";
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
