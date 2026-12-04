const { supabase } = require('../config/supabase');

// 1. Récupérer les ères
async function getEres() {
    const { data, error } = await supabase
        .from('eres')
        .select('*')
        .order('id');

    if (error) throw error;
    return data;
}

// 2. Récupérer les jalons
async function getJalons() {
    const { data, error } = await supabase
        .from('jalons')
        .select('*')
        .order('annee');

    if (error) throw error;
    return data;
}

// 3. Récupérer les compétences vertes
async function getCompetences() {
    const { data, error } = await supabase
        .from('competences_vertes')
        .select('*')
        .order('ordre');

    if (error) throw error;
    return data;
}

// 4. Récupérer le plan d'action
async function getPlanAction() {
    const { data, error } = await supabase
        .from('plan_action')
        .select('*')
        .order('etape');

    if (error) throw error;
    return data;
}

// Exporter les fonctions
module.exports = {
    getEres,
    getJalons,
    getCompetences,
    getPlanAction
};