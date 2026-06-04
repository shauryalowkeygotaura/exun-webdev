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
var articlesBox = document.getElementById("articles");

if (articlesBox) {

  // This function asks the API for news and shows it on the page.
  // "search" is optional - if given, we only get articles with that word in the title.
  function loadNews(search) {
    // Write the loading message straight into the articles box. We can't rely on
    // a separate #status element because the first fetch wipes it with
    // innerHTML = "", which would make later searches crash.
    articlesBox.innerHTML = "<p>Loading latest news...</p>";

    // Free public API, no sign-up or key needed.
    var url = "https://api.spaceflightnewsapi.net/v4/articles/?limit=12";
    if (search) {
      url = url + "&title_contains=" + search;
    }

    // fetch() asks the API for data. .then() runs when the data comes back.
    fetch(url)
      .then(function (response) {
        return response.json(); // turn the reply into a JavaScript object
      })
      .then(function (data) {
        articlesBox.innerHTML = ""; // clear the "loading" text / old results

        if (data.results.length === 0) {
          articlesBox.innerHTML = "<p>No articles found. Try another keyword.</p>";
          return;
        }

        // go through each article and build a card for it
        data.results.forEach(function (article) {
          var card = document.createElement("div");
          card.className = "article-card";
          card.innerHTML =
            '<img src="' + article.image_url + '" alt="">' +
            '<div class="article-body">' +
              '<h3>' + article.title + '</h3>' +
              '<p>' + article.summary.slice(0, 120) + '...</p>' +
              '<a href="' + article.url + '" target="_blank" class="read-link">Read more</a>' +
            '</div>';
          articlesBox.appendChild(card);
        });
      })
      .catch(function () {
        // runs if the internet/API fails
        articlesBox.innerHTML = "<p>Could not load news right now. Please try again.</p>";
      });
  }

  // load news as soon as the page opens
  loadNews("");

  // run the search when the button is clicked
  document.getElementById("searchBtn").addEventListener("click", function () {
    var term = document.getElementById("searchInput").value.trim();
    loadNews(term);
  });
}
