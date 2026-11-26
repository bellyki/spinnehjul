const wheel = document.getElementById("wheel");
const spinBtn = document.getElementById("spin-btn");
const finalValue = document.getElementById("final-value");
const cheerSound = new Audio("cheer.mp3");
const dino = document.getElementById("dino");
const nameInput = document.getElementById("name-input");
const addBtn = document.getElementById("add-btn");
const ticketBody = document.getElementById("ticket-body");

//------------ INNSTILLINGER
const SPIN_SECONDS = 8; //Hvor mange sekunder hjulet spinner
const EXTRA_SPINS = 10; //Hvor mange hele runder det går før det stopper

//Alle som er med, f.eks. { name: "Anna", tickets: 4 }
const people = [];

//Husker hvem som vant sist, så ett lodd kan fjernes ved neste spinn
let winnerPerson = null;

//Er hjulet i gang? (da kan ikke tabellen redigeres)
let isSpinning = false;

//Hvor mange lodd det er til sammen
const totalTickets = () => people.reduce((sum, person) => sum + person.tickets, 0);

//Hvor stor hver bit er, i grader
const getSliceSizes = () => {
  const total = totalTickets();
  return people.map((person) => (person.tickets / total) * 360);
};

//Tell-fargene annenhver gang (siste bit får en tredje farge hvis antallet er oddetall)
const getColors = () =>
  people.map((_, index) => {
    if (people.length % 2 === 1 && index === people.length - 1) return "#d4407f";
    return index % 2 === 0 ? "#a8005f" : "#6b0f3f";
  });

//Lag hjulet
let myChart = new Chart(wheel, {
  plugins: [ChartDataLabels],
  type: "pie",
  data: {
    labels: [],
    datasets: [
      {
        backgroundColor: [],
        data: [],
      },
    ],
  },
  options: {
    responsive: true,
    animation: { duration: 0 },
    rotation: 0,
    plugins: {
      tooltip: false,
      legend: {
        display: false,
      },
      datalabels: {
        color: "#ffffff",
        formatter: (_, context) => context.chart.data.labels[context.dataIndex],
        //Mindre skrift i små biter, større i store biter
        font: (context) => {
          const size = getSliceSizes()[context.dataIndex] || 0;
          return { size: Math.max(8, Math.min(18, size * 1.8)), weight: "bold" };
        },
        //Snu navnet så det peker ut fra midten, som eikene på et sykkelhjul
        rotation: (context) => {
          const sizes = getSliceSizes();
          let start = 0;
          for (let i = 0; i < context.dataIndex; i++) start += sizes[i];
          const middle = start + sizes[context.dataIndex] / 2;
          let angle = (((middle + context.chart.options.rotation - 90) % 360) + 360) % 360;
          //Ikke la teksten stå opp ned på venstre side
          if (angle > 90 && angle < 270) angle += 180;
          return angle;
        },
      },
    },
  },
});

//Tabell som viser hvor mange lodd hver person har – navn og lodd kan redigeres
const updateTable = () => {
  ticketBody.innerHTML = "";

  if (people.length === 0) {
    const tr = document.createElement("tr");
    const td = document.createElement("td");
    td.colSpan = 3;
    td.textContent = "Ingen navn ennå";
    tr.appendChild(td);
    ticketBody.appendChild(tr);
    return;
  }

  //Samme rekkefølge som på hjulet – radene flytter seg ikke mens du redigerer
  people.forEach((person) => {
    const tr = document.createElement("tr");

    //Navn (kan redigeres)
    const nameCell = document.createElement("td");
    const nameField = document.createElement("input");
    nameField.type = "text";
    nameField.className = "edit-name";
    nameField.value = person.name;
    nameField.disabled = isSpinning;
    nameField.addEventListener("change", () => renamePerson(person, nameField.value));
    nameCell.appendChild(nameField);

    //Antall lodd (kan redigeres)
    const amountCell = document.createElement("td");
    amountCell.className = "amount-cell";
    const amountField = document.createElement("input");
    amountField.type = "number";
    amountField.min = "0";
    amountField.className = "edit-amount";
    amountField.value = person.tickets;
    amountField.disabled = isSpinning;
    amountField.addEventListener("change", () => setTickets(person, parseInt(amountField.value)));
    amountCell.appendChild(amountField);

    //Slett-knapp
    const deleteCell = document.createElement("td");
    const deleteBtn = document.createElement("button");
    deleteBtn.className = "delete-btn";
    deleteBtn.textContent = "✕";
    deleteBtn.title = "Fjern " + person.name;
    deleteBtn.disabled = isSpinning;
    deleteBtn.addEventListener("click", () => removePerson(person));
    deleteCell.appendChild(deleteBtn);

    tr.appendChild(nameCell);
    tr.appendChild(amountCell);
    tr.appendChild(deleteCell);
    ticketBody.appendChild(tr);
  });

  //Totalrad nederst
  const totalRow = document.createElement("tr");
  totalRow.className = "total";
  const totalName = document.createElement("td");
  const totalAmount = document.createElement("td");
  const totalEmpty = document.createElement("td");
  totalName.textContent = "Totalt";
  totalAmount.className = "amount-cell";
  totalAmount.textContent = totalTickets();
  totalRow.appendChild(totalName);
  totalRow.appendChild(totalAmount);
  totalRow.appendChild(totalEmpty);
  ticketBody.appendChild(totalRow);
};

//Endre navnet på en person (finnes navnet fra før, slås de sammen)
const renamePerson = (person, newName) => {
  newName = newName.trim();
  if (newName === "") {
    updateTable();
    return;
  }
  const other = people.find(
    (p) => p !== person && p.name.toLowerCase() === newName.toLowerCase()
  );
  if (other) {
    other.tickets += person.tickets;
    people.splice(people.indexOf(person), 1);
    if (winnerPerson === person) winnerPerson = other;
  } else {
    person.name = newName;
  }
  updateWheel();
};

//Endre antall lodd (0 fjerner personen)
const setTickets = (person, amount) => {
  if (isNaN(amount) || amount < 0) {
    updateTable();
    return;
  }
  if (amount === 0) {
    removePerson(person);
    return;
  }
  person.tickets = amount;
  updateWheel();
};

//Fjern en person helt
const removePerson = (person) => {
  const index = people.indexOf(person);
  if (index !== -1) people.splice(index, 1);
  if (winnerPerson === person) winnerPerson = null;
  updateWheel();
};

//Tegn hjulet og tabellen på nytt
const updateWheel = () => {
  myChart.data.labels = people.map((person) => person.name);
  myChart.data.datasets[0].data = people.map((person) => person.tickets);
  myChart.data.datasets[0].backgroundColor = getColors();
  myChart.update();
  updateTable();
};

//Legg til et navn fra tekstfeltet ("Anna X4" eller "X4 Anna" = 4 lodd)
const addName = () => {
  const text = nameInput.value.trim();
  if (text === "") return;

  let name = text;
  let amount = 1;

  //Navn først: "Anna X4"
  const nameFirst = text.match(/^(.+?)\s*[xX×]\s*(\d+)$/);
  //Tall først: "X4 Anna"
  const numberFirst = text.match(/^[xX×]\s*(\d+)\s+(.+)$/);

  if (nameFirst) {
    name = nameFirst[1].trim();
    amount = parseInt(nameFirst[2]);
  } else if (numberFirst) {
    name = numberFirst[2].trim();
    amount = parseInt(numberFirst[1]);
  }

  if (amount < 1) return;

  //Finnes personen fra før (store/små bokstaver spiller ingen rolle)? Da får de flere lodd
  const existing = people.find((person) => person.name.toLowerCase() === name.toLowerCase());
  if (existing) {
    existing.tickets += amount;
  } else {
    people.push({ name: name, tickets: amount });
  }

  nameInput.value = "";
  nameInput.focus();
  updateWheel();
};
addBtn.addEventListener("click", addName);
//Enter-tasten fungerer også
nameInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") addName();
});

//Fjern ett lodd fra forrige vinner (og hele personen hvis de ikke har flere)
const removeWinner = () => {
  if (winnerPerson === null) return;
  if (people.includes(winnerPerson)) {
    winnerPerson.tickets -= 1;
    if (winnerPerson.tickets === 0) {
      people.splice(people.indexOf(winnerPerson), 1);
    }
  }
  winnerPerson = null;
  updateWheel();
};

//Konfetti + jubel når hjulet stopper
const celebrate = () => {
  const tellColors = ["#a8005f", "#6b0f3f", "#f2f7b5", "#ffffff"];
  confetti({ particleCount: 150, spread: 100, origin: { y: 0.6 }, colors: tellColors, scalar: 2 });
  confetti({ particleCount: 80, angle: 60, spread: 70, origin: { x: 0 }, colors: tellColors, scalar: 2 });
  confetti({ particleCount: 80, angle: 120, spread: 70, origin: { x: 1 }, colors: tellColors, scalar: 2 });
  cheerSound.currentTime = 0;
  cheerSound.play();
};

//Finn ut hvilken bit pilen (på høyre side) peker på
const findWinnerIndex = (angleValue) => {
  const pointer = (((90 - angleValue) % 360) + 360) % 360;
  const sizes = getSliceSizes();
  let start = 0;
  for (let i = 0; i < sizes.length; i++) {
    if (pointer < start + sizes[i]) return i;
    start += sizes[i];
  }
  return sizes.length - 1;
};

const valueGenerator = (angleValue) => {
  const index = findWinnerIndex(angleValue);
  const winner = people[index].name;
  finalValue.innerHTML = `<p>VINNEREN ER ${winner}!!!!!</p>`;
  winnerPerson = people[index];
  isSpinning = false;
  updateTable();
  spinBtn.disabled = false;
  celebrate();

  //Egen dino hvis vinneren heter Linda
  if (winner.toLowerCase() === "linda") {
    dino.src = "dino-linda.png";
  } else {
    dino.src = "dino.png";
  }

  //Dansende dino etter hvert spinn
  dino.classList.add("dancing");
  setTimeout(() => dino.classList.remove("dancing"), 6000);
};

//Start spinning
spinBtn.addEventListener("click", () => {
  //Fjern ett lodd fra forrige vinner før nytt spinn
  removeWinner();

  //Ikke spinn hvis hjulet er tomt
  if (people.length === 0) {
    finalValue.innerHTML = `<p>Legg til navn først!</p>`;
    return;
  }

  spinBtn.disabled = true;
  isSpinning = true;
  updateTable();
  cheerSound.pause();
  dino.classList.remove("dancing");
  finalValue.innerHTML = `<p>LYKKE TIL!!</p>`;

  //Velg tilfeldig hvor hjulet skal stoppe
  const randomDegree = Math.random() * 360;
  const startRotation = ((myChart.options.rotation % 360) + 360) % 360;
  const totalRotation = EXTRA_SPINS * 360 + ((randomDegree - startRotation + 360) % 360);
  const startTime = performance.now();

  //Spinn fort først, og brems jevnt ned mot slutten
  const animate = (now) => {
    const progress = Math.min((now - startTime) / (SPIN_SECONDS * 1000), 1);
    const eased = 1 - Math.pow(1 - progress, 4);
    myChart.options.rotation = startRotation + totalRotation * eased;
    myChart.update();

    if (progress < 1) {
      requestAnimationFrame(animate);
    } else {
      myChart.options.rotation = randomDegree;
      myChart.update();
      valueGenerator(randomDegree);
    }
  };
  requestAnimationFrame(animate);
});

updateTable();
