import AsyncStorage from '@react-native-async-storage/async-storage';


const COMMENTS_KEY = 'comments_v1';


export async function saveComments(comments){
try{ await AsyncStorage.setItem(COMMENTS_KEY, JSON.stringify(comments)); } catch(e) { console.warn('saveComments error', e); }
}
export async function loadComments(){
try{ const raw = await AsyncStorage.getItem(COMMENTS_KEY); return raw ? JSON.parse(raw) : []; } catch(e){ console.warn('loadComments error', e); return []; }
}