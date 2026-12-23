//initialize metismenu
$("#metismenu").metisMenu({
    //toggle: false
  });

var slideout = new Slideout({
    'panel': document.getElementById('panel'),
    'menu': document.getElementById('menu'), 
    'padding': 310,
    'tolerance': 70,
    'side': 'right'
});
//opened with keyboard or screen reader: continue in the menu. Wait until it is open,
//otherwise screen readers jump back to the button
function focusMenuWhenOpen() {
    if (!slideout.isOpen()) {
        return;
    }
    slideout.once('open', function() {
        var firstLink = document.querySelector('#menu a[href]');
        if (slideout.isOpen() && firstLink) {
            firstLink.focus();
        }
    });
}
document.querySelector('#toggle-button').addEventListener('click', function(eve) {
    slideout.toggle();
    //clicks by screen readers have no mouse or touch, so detail is 0
    if (eve.detail === 0) {
        focusMenuWhenOpen();
    }
});
//keyboard access: Enter or Space toggles the menu, Escape closes it
var menuButton = document.querySelector('#toggle-button .toggle-button');
document.querySelector('#toggle-button').addEventListener('keydown', function(eve) {
    if (eve.key !== 'Enter' && eve.key !== ' ') {
        return;
    }
    eve.preventDefault();
    if (eve.repeat) {
        return;
    }
    slideout.toggle();
    focusMenuWhenOpen();
});
document.addEventListener('keydown', function(eve) {
    if (eve.key === 'Escape' && slideout.isOpen()) {
        slideout.close();
        if (menuButton) {
            menuButton.focus();
        }
    }
});
function setMenuExpanded(expanded) {
    if (menuButton) {
        menuButton.setAttribute('aria-expanded', expanded);
    }
}
//for closing menu on page click
function close(eve) {
    eve.preventDefault();
    slideout.close();
}
//make the hamburger animation correct when using touch events and add classes as needed
slideout
    .on('beforeopen', function() {
        setMenuExpanded(true);
        this.panel.classList.add('panel-open');
        $(".hamburger").toggleClass("is-active");
        $(".header-hamburger").toggleClass("fixed-open");
        this.panel.classList.add('panel-translating');
    })
    .on('open', function() {
        this.panel.addEventListener('click', close);
    })
    .on('translatestart', function() {
        this.panel.classList.add('panel-translating');
    })
    .on('translateend', function() { 
        this.panel.classList.remove('panel-translating');
    })
    .on('beforeclose', function() {
        setMenuExpanded(false);
        this.panel.removeEventListener('click', close);
        $(".hamburger").removeClass("is-active");
        $(".header-hamburger").removeClass("fixed-open");
    })
    .on('close', function() {
        this.panel.classList.remove('panel-open');
        this.panel.classList.remove('panel-translating');
    });
// Uncomment to have the menu opend on page load. For development...
// $(document).ready(function() {
//     slideout.toggle();
// });