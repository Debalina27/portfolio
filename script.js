function validateForm() {
    let email = document.forms["contactForm"]["email"].value;

    if (email === "" || !email.includes("@")) {
        alert("Please enter a valid email");
        return false;
    }
    return true;
}

function loadXMLData() {
    fetch("data.xml")
        .then(response => response.text())
        .then(data => {
            let parser = new DOMParser();
            let xml = parser.parseFromString(data, "text/xml");

            let skills = xml.getElementsByTagName("skill");

            let output = "<h3>Skills from XML:</h3>";

            for (let i = 0; i < skills.length; i++) {
                output += "<p>" + skills[i].textContent + "</p>";
            }

            document.getElementById("xmlData").innerHTML = output;
        });
}


const text = "Aspiring SOC Analyst | Threat Detection | Incident Response";
let i = 0;

function typingEffect() {
    const element = document.getElementById("typing");

    if (i < text.length) {
        element.innerHTML += text.charAt(i);
        i++;
        setTimeout(typingEffect, 50);
    }
}

window.onload = typingEffect;


const sections = document.querySelectorAll("section");

window.addEventListener("scroll", () => {
    sections.forEach(section => {
        const top = section.getBoundingClientRect().top;
        if (top < window.innerHeight - 100) {
            section.style.opacity = 1;
            section.style.transform = "translateY(0)";
        }
    });
});

window.onload = function() {
    document.body.style.opacity = 1;
};

