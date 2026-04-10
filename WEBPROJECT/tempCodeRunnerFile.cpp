#include<iostream>
using namespace std;
NaiveStringMatching(String text, String word){
    int m=text.length();
    int n=word.length();
    for(int i=0;i<=m-n;i++){
        int j=0;
        for(j=0;j<n;j++){
            if(text[i+j]!=word[j]){
                break;
            }
        }
        if(j==n){
            cout<<"Pattern found at index: "<<i<<endl;
        }
    }
}
int main(){
    string text;
    string word;
    cin>>text;
    cin>>word;
    NaiveStringMatching(text,word);
}