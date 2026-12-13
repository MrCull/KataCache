using System;

public string ReverseText(string text)
{
    var characters = new char[text.Length];
    for (int i = 0; i < text.Length; i++)
        characters[i] = text[text.Length - 1 - i];
    return new string(characters);
}
