#![no_std]
use soroban_sdk::{
    contract, contractimpl, contracttype, token, Address, Env, String, Vec
};

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub enum ProjectState {
    Open = 0,
    InProgress = 1,
    Completed = 2,
    Canceled = 3,
}

#[contracttype]
pub struct Project {
    pub id: u32,
    pub client: Address,
    pub title: String,
    pub description: String,
    pub budget: i128,
    pub token: Address, // Token address for escrow
    pub state: ProjectState,
    pub selected_freelancer: Option<Address>,
    pub hourly_rate: i128,
    pub total_hours_logged: u32,
    pub total_hours_approved: u32,
}

#[contracttype]
pub struct Bid {
    pub project_id: u32,
    pub freelancer: Address,
    pub price: i128,
    pub hourly_rate: i128,
}

#[contracttype]
#[derive(Clone)]
pub enum DataKey {
    Project(u32),
    Bid(u32, Address),
    BidList(u32),
    Counter,
}

#[contract]
pub struct LancerstellContract;

#[contractimpl]
impl LancerstellContract {
    /// Initialize a new project and return its generated ID
    pub fn create_project(
        env: Env,
        client: Address,
        title: String,
        description: String,
        budget: i128,
        token: Address,
    ) -> u32 {
        client.require_auth();

        let mut next_id: u32 = env.storage().instance().get(&DataKey::Counter).unwrap_or(0);
        next_id += 1;

        let project = Project {
            id: next_id,
            client,
            title,
            description,
            budget,
            token,
            state: ProjectState::Open,
            selected_freelancer: None,
            hourly_rate: 0,
            total_hours_logged: 0,
            total_hours_approved: 0,
        };

        env.storage().instance().set(&DataKey::Counter, &next_id);
        env.storage().persistent().set(&DataKey::Project(next_id), &project);

        next_id
    }

    /// Submit a bid for a project
    pub fn submit_bid(env: Env, project_id: u32, freelancer: Address, price: i128, hourly_rate: i128) {
        freelancer.require_auth();

        let project: Project = env.storage().persistent().get(&DataKey::Project(project_id)).unwrap();
        assert_eq!(project.state, ProjectState::Open);

        let bid = Bid {
            project_id,
            freelancer: freelancer.clone(),
            price,
            hourly_rate,
        };

        env.storage().persistent().set(&DataKey::Bid(project_id, freelancer.clone()), &bid);

        // Track bidders list
        let mut bidders: Vec<Address> = env.storage().persistent()
            .get(&DataKey::BidList(project_id))
            .unwrap_or(Vec::new(&env));
        bidders.push_back(freelancer);
        env.storage().persistent().set(&DataKey::BidList(project_id), &bidders);
    }

    /// Client accepts a bid, which acts as Escrow Deposit.
    /// The contract pulls funds from the Client to the Contract balance.
    pub fn accept_bid(env: Env, project_id: u32, client: Address, freelancer: Address) {
        client.require_auth();

        let mut project: Project = env.storage().persistent().get(&DataKey::Project(project_id)).unwrap();
        
        // Validation
        assert_eq!(project.client, client);
        assert_eq!(project.state, ProjectState::Open);

        let bid: Bid = env.storage().persistent().get(&DataKey::Bid(project_id, freelancer.clone())).unwrap();
        
        // Move funds from client to this contract (Escrow)
        let token_client = token::Client::new(&env, &project.token);
        token_client.transfer(&client, &env.current_contract_address(), &bid.price);

        // Update project state
        project.state = ProjectState::InProgress;
        project.selected_freelancer = Some(freelancer);
        project.budget = bid.price; // Update budget to agreed max price (escrow)
        project.hourly_rate = bid.hourly_rate;

        env.storage().persistent().set(&DataKey::Project(project_id), &project);
    }

    /// Log hours worked by the freelancer
    pub fn log_hours(env: Env, project_id: u32, freelancer: Address, hours: u32) {
        freelancer.require_auth();

        let mut project: Project = env.storage().persistent().get(&DataKey::Project(project_id)).unwrap();
        assert_eq!(project.state, ProjectState::InProgress);
        assert_eq!(project.selected_freelancer.clone().unwrap(), freelancer);

        project.total_hours_logged += hours;

        env.storage().persistent().set(&DataKey::Project(project_id), &project);
    }

    /// Client approves logged hours, releasing payment from Escrow
    pub fn approve_and_pay_hours(env: Env, project_id: u32, client: Address, hours: u32) {
        client.require_auth();

        let mut project: Project = env.storage().persistent().get(&DataKey::Project(project_id)).unwrap();
        assert_eq!(project.client, client);
        assert_eq!(project.state, ProjectState::InProgress);

        // Ensure we don't approve more hours than logged
        assert!(project.total_hours_approved + hours <= project.total_hours_logged);

        let payout = (hours as i128) * project.hourly_rate;
        let total_paid = (project.total_hours_approved as i128) * project.hourly_rate;
        let remaining_budget = project.budget - total_paid;

        // Ensure escrow has enough budget
        assert!(payout <= remaining_budget);

        project.total_hours_approved += hours;

        let freelancer = project.selected_freelancer.clone().unwrap();
        let token_client = token::Client::new(&env, &project.token);
        token_client.transfer(&env.current_contract_address(), &freelancer, &payout);

        env.storage().persistent().set(&DataKey::Project(project_id), &project);
    }

    /// Get a project by ID
    pub fn get_project(env: Env, project_id: u32) -> Project {
        env.storage().persistent().get(&DataKey::Project(project_id)).unwrap()
    }

    /// Get total number of projects created
    pub fn get_project_count(env: Env) -> u32 {
        env.storage().instance().get(&DataKey::Counter).unwrap_or(0)
    }

    /// Get a specific bid
    pub fn get_bid(env: Env, project_id: u32, freelancer: Address) -> Bid {
        env.storage().persistent().get(&DataKey::Bid(project_id, freelancer)).unwrap()
    }

    /// Get all bidders for a project
    pub fn get_bidders(env: Env, project_id: u32) -> Vec<Address> {
        env.storage().persistent()
            .get(&DataKey::BidList(project_id))
            .unwrap_or(Vec::new(&env))
    }

    /// Mark project as completed
    pub fn mark_completed(env: Env, project_id: u32, client: Address) {
        client.require_auth();

        let mut project: Project = env.storage().persistent().get(&DataKey::Project(project_id)).unwrap();
        
        // Validation
        assert_eq!(project.client, client);
        assert_eq!(project.state, ProjectState::InProgress);

        // Calculate remaining budget
        let total_paid = (project.total_hours_approved as i128) * project.hourly_rate;
        let remaining_budget = project.budget - total_paid;

        // Route remaining budget based on project type
        if remaining_budget > 0 {
            if project.hourly_rate == 0 {
                // Fixed price: pay remaining to freelancer
                let freelancer = project.selected_freelancer.clone().unwrap();
                let token_client = token::Client::new(&env, &project.token);
                token_client.transfer(&env.current_contract_address(), &freelancer, &remaining_budget);
            } else {
                // Hourly track: refund remaining budget to client
                let token_client = token::Client::new(&env, &project.token);
                token_client.transfer(&env.current_contract_address(), &client, &remaining_budget);
            }
        }

        // Terminate project
        project.state = ProjectState::Completed;
        env.storage().persistent().set(&DataKey::Project(project_id), &project);
    }
}
