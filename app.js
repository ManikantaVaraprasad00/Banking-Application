// Observer Pattern: Subject and Observer
class Subject {
    constructor() {
        this.observers = [];
    }
    addObserver(observer) {
        this.observers.push(observer);
    }
    removeObserver(observer) {
        this.observers = this.observers.filter(obs => obs !== observer);
    }
    notify(data) {
        this.observers.forEach(observer => observer.update(data));
    }
}

class NotificationService {
    constructor() {
        this.element = document.getElementById('notification-list');
    }
    update(message) {
        const p = document.createElement('p');
        p.textContent = message;
        this.element.appendChild(p);
        this.element.scrollTop = this.element.scrollHeight;
    }
}

// Strategy Pattern for Interest Calculation
class InterestStrategy {
    calculateInterest(balance) {
        throw new Error('Must implement calculateInterest');
    }
}

class SavingsInterest extends InterestStrategy {
    calculateInterest(balance) {
        return balance * 0.03; // 3% annual interest
    }
}

class FixedDepositInterest extends InterestStrategy {
    calculateInterest(balance) {
        return balance * 0.05; // 5% annual interest
    }
}

class CurrentInterest extends InterestStrategy {
    calculateInterest(balance) {
        return 0; // No interest for current accounts
    }
}

// Command Pattern for Transactions
class Command {
    execute() {
        throw new Error('Must implement execute');
    }
    undo() {
        throw new Error('Must implement undo');
    }
    getDescription() {
        throw new Error('Must implement getDescription');
    }
}

class DepositCommand extends Command {
    constructor(account, amount) {
        super();
        this.account = account;
        this.amount = amount;
    }
    execute() {
        this.account.deposit(this.amount);
    }
    undo() {
        this.account.withdraw(this.amount);
    }
    getDescription() {
        return `Deposited $${this.amount} to account ${this.account.id}`;
    }
}

class WithdrawCommand extends Command {
    constructor(account, amount) {
        super();
        this.account = account;
        this.amount = amount;
    }
    execute() {
        this.account.withdraw(this.amount);
    }
    undo() {
        this.account.deposit(this.amount);
    }
    getDescription() {
        return `Withdrew $${this.amount} from account ${this.account.id}`;
    }
}

class TransferCommand extends Command {
    constructor(fromAccount, toAccount, amount) {
        super();
        this.fromAccount = fromAccount;
        this.toAccount = toAccount;
        this.amount = amount;
    }
    execute() {
        this.fromAccount.withdraw(this.amount);
        this.toAccount.deposit(this.amount);
    }
    undo() {
        this.toAccount.withdraw(this.amount);
        this.fromAccount.deposit(this.amount);
    }
    getDescription() {
        return `Transferred $${this.amount} from account ${this.fromAccount.id} to ${this.toAccount.id}`;
    }
}

// Account Class using Observer and Strategy
class Account extends Subject {
    constructor(id, type, initialBalance) {
        super();
        this.id = id;
        this.type = type;
        this.balance = initialBalance;
        this.interestStrategy = this.getInterestStrategy();
        this.addObserver(new NotificationService());
    }

    getInterestStrategy() {
        switch (this.type) {
            case 'savings':
                return new SavingsInterest();
            case 'fixed-deposit':
                return new FixedDepositInterest();
            case 'current':
                return new CurrentInterest();
        }
    }

    deposit(amount) {
        this.balance += amount;
        this.notify(`Deposited $${amount} to account ${this.id}. New balance: $${this.balance.toFixed(2)}`);
    }

    withdraw(amount) {
        if (this.balance >= amount) {
            this.balance -= amount;
            this.notify(`Withdrew $${amount} from account ${this.id}. New balance: $${this.balance.toFixed(2)}`);
        } else {
            this.notify(`Insufficient funds for withdrawal from account ${this.id}`);
        }
    }

    calculateInterest() {
        return this.interestStrategy.calculateInterest(this.balance);
    }
}

// Account Manager to handle accounts and commands
class AccountManager {
    constructor() {
        this.accounts = {};
        this.commandHistory = [];
        this.history = [];
    }

    createAccount(type, initialBalance) {
        const id = Date.now().toString();
        const account = new Account(id, type, initialBalance);
        this.accounts[id] = account;
        return id;
    }

    executeCommand(command) {
        command.execute();
        this.commandHistory.push(command);
        this.history.push(command.getDescription());
        updateHistory();
    }

    undoLastCommand() {
        if (this.commandHistory.length > 0) {
            const command = this.commandHistory.pop();
            command.undo();
            this.history.pop();
            updateHistory();
        }
    }

    getAccount(id) {
        return this.accounts[id];
    }
}

// UI Logic
const accountManager = new AccountManager();

document.getElementById('account-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const type = document.getElementById('account-type').value;
    const balance = parseFloat(document.getElementById('initial-balance').value);
    const id = accountManager.createAccount(type, balance);
    updateAccountsList();
    alert(`Account created with ID: ${id}`);
});

function updateAccountsList() {
    const list = document.getElementById('accounts-list');
    list.innerHTML = '';
    for (const id in accountManager.accounts) {
        const account = accountManager.accounts[id];
        const div = document.createElement('div');
        div.className = 'account-item';
        div.innerHTML = `<strong>ID: ${id}</strong> - Type: ${account.type} - Balance: $${account.balance.toFixed(2)}`;
        list.appendChild(div);
    }
}

document.getElementById('transaction-type').addEventListener('change', (e) => {
    const toAccountLabel = document.getElementById('to-account-label');
    const toAccountInput = document.getElementById('to-account');
    if (e.target.value === 'transfer') {
        toAccountLabel.style.display = 'block';
        toAccountInput.style.display = 'block';
        toAccountInput.required = true;
    } else {
        toAccountLabel.style.display = 'none';
        toAccountInput.style.display = 'none';
        toAccountInput.required = false;
    }
});

document.getElementById('transaction-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const accountId = document.getElementById('account-id').value;
    const type = document.getElementById('transaction-type').value;
    const amount = parseFloat(document.getElementById('amount').value);
    const account = accountManager.getAccount(accountId);
    if (!account) {
        alert('Account not found');
        return;
    }
    let command;
    if (type === 'deposit') {
        command = new DepositCommand(account, amount);
    } else if (type === 'withdraw') {
        command = new WithdrawCommand(account, amount);
    } else if (type === 'transfer') {
        const toAccountId = document.getElementById('to-account').value;
        const toAccount = accountManager.getAccount(toAccountId);
        if (!toAccount) {
            alert('To account not found');
            return;
        }
        command = new TransferCommand(account, toAccount, amount);
    }
    accountManager.executeCommand(command);
    updateAccountsList();
});

document.getElementById('undo-btn').addEventListener('click', () => {
    accountManager.undoLastCommand();
    updateAccountsList();
});

function updateHistory() {
    const list = document.getElementById('transaction-history');
    list.innerHTML = '';
    accountManager.history.forEach(item => {
        const p = document.createElement('p');
        p.textContent = item;
        list.appendChild(p);
    });
}

document.getElementById('interest-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const accountId = document.getElementById('interest-account-id').value;
    const account = accountManager.getAccount(accountId);
    if (!account) {
        alert('Account not found');
        return;
    }
    const interest = account.calculateInterest();
    document.getElementById('interest-result').textContent = `Interest: $${interest.toFixed(2)}`;
});
